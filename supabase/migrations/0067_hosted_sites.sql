-- Members' sites hosted by us (hosting/worker.mjs): one per project. Only the
-- server reads and writes; the files themselves are on Cloudflare.
create table if not exists public.hosted_sites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  project smallint not null default 1 check (project in (1, 2)),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,40}$'),
  version text,
  files integer,
  bytes integer,
  published_at timestamptz,
  suspended_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, project)
);
alter table public.hosted_sites enable row level security;
revoke all on public.hosted_sites from anon, authenticated;
grant select, insert, update, delete on public.hosted_sites to service_role;
