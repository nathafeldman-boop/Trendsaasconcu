-- "Formats viraux": a catalog of viral video formats (added by admins, each
-- broken down by Claude) and the members' attempts at reproducing them.

create table if not exists public.viral_formats (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  niche text,
  platform text not null default 'TikTok',
  -- Path in the private "viral-formats" bucket; pages get a signed URL.
  video_path text not null,
  duration_s numeric not null,
  -- { hook, beats[], on_screen_text, rhythm, cta, steps[] } (lib/formats/types.ts)
  breakdown jsonb not null,
  -- Measured in the browser: { cuts: number[], shotsPer10s, avgShot, ... }
  fingerprint jsonb not null,
  published boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.viral_formats enable row level security;

-- Paying members (and admins) read the published formats; writes go through
-- the service role in the admin API.
drop policy if exists "members read published formats" on public.viral_formats;
create policy "members read published formats" on public.viral_formats
  for select to authenticated
  using (
    published
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and (p.has_access or p.is_admin)
    )
  );

create table if not exists public.format_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  format_id uuid not null references public.viral_formats (id) on delete cascade,
  score integer not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists format_attempts_user_format on public.format_attempts (user_id, format_id, created_at desc);
alter table public.format_attempts enable row level security;

drop policy if exists "members read own attempts" on public.format_attempts;
create policy "members read own attempts" on public.format_attempts
  for select to authenticated
  using (user_id = auth.uid());

grant select on public.viral_formats, public.format_attempts to authenticated;
grant all on public.viral_formats, public.format_attempts to service_role;

-- Private bucket: videos are only reachable through short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('viral-formats', 'viral-formats', false, 104857600, array['video/mp4', 'video/quicktime', 'video/webm', 'image/jpeg'])
on conflict (id) do nothing;
