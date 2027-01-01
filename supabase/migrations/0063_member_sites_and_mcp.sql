-- "Mon site": the address of each member's SaaS, what we read on it, and what
-- changed between two reads. No AI: lib/site/check.ts reads the public page.
create table if not exists public.member_sites (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  url text not null,
  report jsonb,
  -- Latest first: [{"at": timestamp, "changes": [text]}]
  history jsonb not null default '[]'::jsonb,
  -- The AI's advice on the page, one a day at most.
  advice jsonb,
  checked_at timestamptz,
  created_at timestamptz not null default now()
);

-- The member's own address for the SaaSFounder MCP server. `hash` finds the
-- member, `secret` (encrypted by the app) shows the address again.
create table if not exists public.mcp_keys (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  hash text not null unique,
  secret text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  day date,
  calls integer not null default 0
);

-- A second SaaS, paid on top of the plan. One project at a time sits in the
-- usual per-member tables; the other waits in `parked` (switch_project).
create table if not exists public.second_projects (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  active boolean not null default false,
  offer text not null check (offer in ('month', 'quarter', 'lifetime')),
  subscription_id text unique,
  paid_at timestamptz not null default now(),
  current smallint not null default 1 check (current in (1, 2)),
  parked jsonb not null default '{}'::jsonb
);

alter table public.member_sites enable row level security;
alter table public.mcp_keys enable row level security;
alter table public.second_projects enable row level security;
revoke all on public.member_sites, public.mcp_keys, public.second_projects from anon, authenticated;
grant select, insert, update, delete on public.member_sites, public.mcp_keys, public.second_projects to service_role;
-- The coach reads the member's own site; everything else goes through the server.
grant select on public.member_sites to authenticated;
drop policy if exists "Members read their own site" on public.member_sites;
create policy "Members read their own site" on public.member_sites for select to authenticated using ((select auth.uid()) = user_id);

-- "Le point du jour": the goal of a day, and what it really brought.
create table if not exists public.daily_checkins (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  goal integer check (goal between 0 and 1000000),
  revenue numeric(10, 2) check (revenue between 0 and 10000000),
  views integer check (views between 0 and 1000000000),
  habits jsonb not null default '{}'::jsonb check (pg_column_size(habits) < 500),
  primary key (user_id, day)
);
alter table public.daily_checkins enable row level security;
revoke all on public.daily_checkins from anon, authenticated;
grant select, insert, update on public.daily_checkins to authenticated;
grant select, insert, update, delete on public.daily_checkins to service_role;
drop policy if exists "Members keep their own days" on public.daily_checkins;
create policy "Members keep their own days" on public.daily_checkins for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- One call to the MCP server: who it is, counted against a daily limit.
-- Nothing back: unknown address, or the limit is reached.
create or replace function public.mcp_use(p_hash text, p_limit integer) returns uuid
language sql security invoker set search_path = '' as $$
  update public.mcp_keys
     set calls = case when day = current_date then calls + 1 else 1 end, day = current_date, last_used_at = now()
   where hash = p_hash and (day is distinct from current_date or calls < p_limit)
  returning user_id
$$;
revoke execute on function public.mcp_use(text, integer) from public, anon, authenticated;
grant execute on function public.mcp_use(text, integer) to service_role;

-- Once the MVP is launched, the project keeps its SaaS: the idea can no longer
-- be replaced from the member's side. Members who launched before this rule
-- have no launched_at, and stay free to change.
alter table public.builder_progress add column if not exists launched_at timestamptz;
create or replace function public.lock_launched_project() returns trigger
language plpgsql set search_path = '' as $$
declare
  member boolean := current_user in ('authenticated', 'anon');
begin
  if tg_op = 'DELETE' then
    if member and old.launched_at is not null then raise exception 'project_locked'; end if;
    return old;
  end if;
  if not member then return new; end if;
  if tg_op = 'INSERT' then
    new.launched_at := case when new.mvp_launched then now() end;
    return new;
  end if;
  new.launched_at := old.launched_at;
  if old.launched_at is not null then
    if new.idea_text is distinct from old.idea_text or new.mvp_launched is not true then raise exception 'project_locked'; end if;
  elsif new.mvp_launched and old.mvp_launched is not true then
    new.launched_at := now();
  end if;
  return new;
end $$;
drop trigger if exists lock_launched_project on public.builder_progress;
create trigger lock_launched_project before insert or update or delete on public.builder_progress
  for each row execute function public.lock_launched_project();

-- The site of the parked project keeps counting its visitors.
alter table public.site_stats alter column user_id drop not null;
alter table public.site_stats add column if not exists parked_user uuid references auth.users (id) on delete cascade;
create index if not exists site_stats_parked_idx on public.site_stats (parked_user);
do $$ begin
  execute replace(
    pg_get_functiondef('public.collect_stats(text, uuid, text, text, jsonb)'::regprocedure),
    'where p.id = site.user_id', 'where p.id = coalesce(site.user_id, site.parked_user)');
end $$;

-- Puts project p_to (1 or 2) in the member's tables and parks the other one.
-- A column added later to one of these tables must accept null.
create or replace function public.switch_project(p_user uuid, p_to integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  r public.second_projects;
  old jsonb;
  stats uuid;
begin
  select * into r from public.second_projects where user_id = p_user for update;
  if not found or p_to not in (1, 2) or r.current = p_to or (p_to = 2 and not r.active) then return false; end if;

  old := jsonb_build_object(
    'builder_progress', (select to_jsonb(t) from public.builder_progress t where t.user_id = p_user),
    'marketing_progress', (select to_jsonb(t) from public.marketing_progress t where t.user_id = p_user),
    'launch_state', (select to_jsonb(t) from public.launch_state t where t.user_id = p_user),
    'stripe_connections', (select to_jsonb(t) from public.stripe_connections t where t.user_id = p_user),
    'member_sites', (select to_jsonb(t) from public.member_sites t where t.user_id = p_user),
    'daily_checkins', (select jsonb_agg(to_jsonb(t)) from public.daily_checkins t where t.user_id = p_user));

  delete from public.builder_progress where user_id = p_user;
  delete from public.marketing_progress where user_id = p_user;
  delete from public.launch_state where user_id = p_user;
  delete from public.stripe_connections where user_id = p_user;
  delete from public.member_sites where user_id = p_user;
  delete from public.daily_checkins where user_id = p_user;

  if jsonb_typeof(r.parked -> 'builder_progress') = 'object' then
    insert into public.builder_progress select * from jsonb_populate_record(null::public.builder_progress, r.parked -> 'builder_progress');
  end if;
  if jsonb_typeof(r.parked -> 'marketing_progress') = 'object' then
    insert into public.marketing_progress select * from jsonb_populate_record(null::public.marketing_progress, r.parked -> 'marketing_progress');
  end if;
  if jsonb_typeof(r.parked -> 'launch_state') = 'object' then
    insert into public.launch_state select * from jsonb_populate_record(null::public.launch_state, r.parked -> 'launch_state');
  end if;
  if jsonb_typeof(r.parked -> 'stripe_connections') = 'object' then
    insert into public.stripe_connections select * from jsonb_populate_record(null::public.stripe_connections, r.parked -> 'stripe_connections');
  end if;
  if jsonb_typeof(r.parked -> 'member_sites') = 'object' then
    insert into public.member_sites select * from jsonb_populate_record(null::public.member_sites, r.parked -> 'member_sites');
  end if;
  if jsonb_typeof(r.parked -> 'daily_checkins') = 'array' then
    insert into public.daily_checkins select * from jsonb_populate_recordset(null::public.daily_checkins, r.parked -> 'daily_checkins');
  end if;

  update public.site_stats set user_id = null, parked_user = p_user where user_id = p_user returning id into stats;
  update public.site_stats set user_id = p_user, parked_user = null where parked_user = p_user and id is distinct from stats;

  update public.second_projects set current = p_to, parked = old where user_id = p_user;
  return true;
end $$;
revoke execute on function public.switch_project(uuid, integer) from public, anon, authenticated;
grant execute on function public.switch_project(uuid, integer) to service_role;
