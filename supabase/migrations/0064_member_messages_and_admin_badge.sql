-- A message from the team, shown at the top of the member's space until they
-- close it. Written by the server; the member reads theirs and marks it read.
create table if not exists public.member_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body text not null,
  -- [{ "title", "text", "href"?, "cta"? }]
  steps jsonb not null default '[]'::jsonb,
  read_at timestamptz
);
create index if not exists member_messages_user on public.member_messages (user_id, created_at desc);
alter table public.member_messages enable row level security;
create policy "members read their messages" on public.member_messages for select to authenticated using (user_id = (select auth.uid()));
create policy "members close their messages" on public.member_messages for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.member_messages from anon, authenticated;
grant select, update (read_at) on public.member_messages to authenticated;
grant all on public.member_messages to service_role;

-- When each admin last opened « Messages »: what came after is the number on the menu.
create table if not exists public.admin_message_reads (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table public.admin_message_reads enable row level security;
revoke all on public.admin_message_reads from anon, authenticated;
grant all on public.admin_message_reads to service_role;

-- Messages the signed-in admin hasn't opened yet; with p_seen, marks them all seen.
create or replace function public.admin_unread_messages(p_seen boolean default false) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if not exists (select 1 from public.profiles p where p.id = me and p.is_admin) then return 0; end if;
  if p_seen then
    insert into public.admin_message_reads (user_id, seen_at) values (me, now())
      on conflict (user_id) do update set seen_at = excluded.seen_at;
    return 0;
  end if;
  return (select count(*)::int from public.contact_messages m
    where m.created_at > coalesce((select r.seen_at from public.admin_message_reads r where r.user_id = me), '-infinity'::timestamptz)
      and m.handled_at is null);
end $$;
revoke all on function public.admin_unread_messages(boolean) from public, anon;
grant execute on function public.admin_unread_messages(boolean) to authenticated;
