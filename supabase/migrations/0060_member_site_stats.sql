-- "Visiteurs": each member's own site statistics (pages, clicks, funnel).
-- Their site loads /s.js, which sends events straight to collect_stats()
-- below, so a visit costs no server time on Vercel. What a member can cost is
-- bounded by a monthly number of events per plan and 90 days of history.

create table if not exists public.site_stats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  -- Public by nature: it is written in the page of the member's site.
  key text not null unique default 'sf_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 24),
  domain text not null,
  -- Ordered steps: [{"t": "v" | "p" | "c" | "e", "v": text}]
  funnel jsonb not null default '[]'::jsonb,
  advice jsonb,
  -- Where the code was seen running, when it isn't the address given.
  other_host text,
  first_event_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.site_events (
  id bigint generated always as identity primary key,
  site_id uuid not null references public.site_stats (id) on delete cascade,
  at timestamptz not null default now(),
  visitor uuid not null,
  kind text not null check (kind in ('p', 'c', 'e')),
  name text not null,
  path text not null,
  source text not null,
  device text not null,
  country text
);
create index if not exists site_events_site_at_idx on public.site_events (site_id, at);
-- For the daily clean-up below.
create index if not exists site_events_at_idx on public.site_events using brin (at);

create table if not exists public.site_usage (
  site_id uuid not null references public.site_stats (id) on delete cascade,
  month date not null,
  events integer not null default 0,
  primary key (site_id, month)
);

-- Server only: no policies.
alter table public.site_stats enable row level security;
alter table public.site_events enable row level security;
alter table public.site_usage enable row level security;
revoke all on public.site_stats, public.site_events, public.site_usage from anon, authenticated;
grant select, insert, update, delete on public.site_stats, public.site_events, public.site_usage to service_role;

-- Events a plan includes per month; 0 = not included. Same rule as the
-- "stats" feature in lib/stripe/plans.ts. No plan = access code: everything.
create or replace function public.stats_quota(p_plan text) returns integer
language sql immutable set search_path = '' as $$
  select case p_plan when 'weekly' then 0 when 'monthly' then 50000 else 100000 end
$$;
revoke execute on function public.stats_quota(text) from public, anon, authenticated;
grant execute on function public.stats_quota(text) to service_role;

-- Called by visitors of members' sites (anon). Accepts events only for a known
-- key, from that member's own address, while their plan and quota allow it.
-- 'stop' tells the page to send nothing more for this visit.
create or replace function public.collect_stats(k text, v uuid, s text, d text, e jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  h json := nullif(current_setting('request.headers', true), '')::json;
  host text := lower(regexp_replace(coalesce(h ->> 'origin', ''), '^https?://(www\.)?', ''));
  site public.site_stats;
  quota integer;
  n integer;
  this_month date := date_trunc('month', now())::date;
begin
  if v is null or k is null or jsonb_typeof(e) is distinct from 'array' then return 'stop'; end if;
  n := jsonb_array_length(e);
  if n = 0 or n > 20 or pg_column_size(e) > 8000 then return 'stop'; end if;
  if coalesce(h ->> 'user-agent', '') ~* '(bot|crawl|spider|headless|lighthouse|preview|slurp|facebookexternalhit)' then return 'stop'; end if;

  select * into site from public.site_stats where key = k;
  if not found then return 'stop'; end if;
  if host <> site.domain and right(host, length(site.domain) + 1) <> '.' || site.domain then
    if host <> '' and host is distinct from site.other_host then
      update public.site_stats set other_host = left(host, 200) where id = site.id;
    end if;
    return 'stop';
  end if;

  select case when p.is_admin then 100000 when p.has_access then public.stats_quota(p.plan) else 0 end
    into quota from public.profiles p where p.id = site.user_id;
  if coalesce(quota, 0) = 0 then return 'stop'; end if;

  insert into public.site_usage as u (site_id, month, events) values (site.id, this_month, n)
    on conflict (site_id, month) do update set events = u.events + n where u.events + n <= quota;
  if not found then return 'stop'; end if;

  insert into public.site_events (site_id, at, visitor, kind, name, path, source, device, country)
  select site.id,
         now() - make_interval(secs => least(greatest(coalesce((x ->> 'a')::numeric, 0), 0), 60000)::double precision / 1000),
         v, x ->> 'k', left(x ->> 'n', 80), left(coalesce(x ->> 'p', '/'), 120),
         left(coalesce(nullif(s, ''), 'direct'), 60),
         case when d in ('m', 't', 'o') then d else 'o' end,
         case when h ->> 'cf-ipcountry' ~ '^[A-Z]{2}$' then h ->> 'cf-ipcountry' end
  from jsonb_array_elements(e) x
  where x ->> 'k' in ('p', 'c', 'e') and coalesce(x ->> 'n', '') <> '' and coalesce(x ->> 'a', '0') ~ '^\d{1,12}$';

  if site.first_event_at is null then
    update public.site_stats set first_event_at = now(), other_host = null where id = site.id;
  end if;
  return 'ok';
end $$;
revoke execute on function public.collect_stats(text, uuid, text, text, jsonb) from public, authenticated;
grant execute on function public.collect_stats(text, uuid, text, text, jsonb) to anon, service_role;

-- Everything the "Visiteurs" tab shows, in one call.
create or replace function public.stats_report(p_site uuid, p_days integer) returns jsonb
language sql stable set search_path = '' as $$
  with bounds as (
    select ((now() at time zone 'Europe/Paris')::date - (p_days - 1)) as d0,
           (((now() at time zone 'Europe/Paris')::date - (p_days - 1))::timestamp at time zone 'Europe/Paris') as t0
  ),
  ev as materialized (
    select e.* from public.site_events e, bounds b where e.site_id = p_site and e.at >= b.t0
  ),
  -- One line per visitor: first source, last page.
  vis as materialized (
    select visitor,
           (array_agg(source order by at, id))[1] as source,
           (array_agg(device order by at, id))[1] as device,
           (array_agg(country order by at, id))[1] as country,
           (array_agg(path order by at desc, id desc))[1] as last_path,
           min(at) as first_at, max(at) as last_at, count(*) as n
    from ev group by visitor
  )
  select jsonb_build_object(
    'visitors', (select count(*) from vis),
    'views', (select count(*) from ev where kind = 'p'),
    'single', (select count(*) from vis where n = 1),
    'before', (select count(distinct e.visitor) from public.site_events e, bounds b
               where e.site_id = p_site and e.at < b.t0 and e.at >= b.t0 - make_interval(days => p_days)),
    'live', coalesce((select jsonb_agg(l) from (select last_path as path, count(*) as n from vis
               where last_at > now() - interval '5 minutes' group by 1 order by 2 desc limit 8) l), '[]'),
    'days', (select jsonb_agg(jsonb_build_object('d', g.d, 'n', coalesce(c.n, 0)) order by g.d) from bounds b
               cross join lateral (select b.d0 + i as d from generate_series(0, p_days - 1) i) g
               left join (select (at at time zone 'Europe/Paris')::date as d, count(distinct visitor) as n from ev group by 1) c using (d)),
    'pages', coalesce((select jsonb_agg(p) from (
               select e.path, count(distinct e.visitor) as n,
                      (select count(*) from vis where last_path = e.path) as leave
               from ev e where e.kind = 'p' group by e.path order by 2 desc, 1 limit 15) p), '[]'),
    'clicks', coalesce((select jsonb_agg(c) from (
               select name, count(distinct visitor) as n from ev where kind = 'c' group by 1 order by 2 desc, 1 limit 15) c), '[]'),
    'events', coalesce((select jsonb_agg(c) from (
               select name, count(distinct visitor) as n from ev where kind = 'e' group by 1 order by 2 desc, 1 limit 15) c), '[]'),
    'sources', coalesce((select jsonb_agg(s) from (select source as name, count(*) as n from vis group by 1 order by 2 desc, 1 limit 8) s), '[]'),
    'devices', coalesce((select jsonb_agg(s) from (select device as name, count(*) as n from vis group by 1 order by 2 desc) s), '[]'),
    'countries', coalesce((select jsonb_agg(s) from (select country as name, count(*) as n from vis where country is not null group by 1 order by 2 desc, 1 limit 8) s), '[]'),
    'journeys', coalesce((select jsonb_agg(j order by j.last_at desc) from (
               select v.visitor, v.source, v.device, v.country, v.last_at, v.n,
                      (select jsonb_agg(jsonb_build_object('k', t.kind, 'n', t.name, 'at', t.at) order by t.at, t.id)
                       from (select * from ev e where e.visitor = v.visitor order by at desc, id desc limit 12) t) as steps
               from vis v order by v.last_at desc limit 20) j), '[]')
  )
$$;
revoke execute on function public.stats_report(uuid, integer) from public, anon, authenticated;
grant execute on function public.stats_report(uuid, integer) to service_role;

-- The member's funnel: how many visitors reached each step, in order, and the
-- same from first to last step by source. Steps: v = any visit, p = page
-- (a final * matches everything under it), c = click, e = event.
create or replace function public.stats_funnel(p_site uuid, p_days integer, p_steps jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  total integer := coalesce(jsonb_array_length(p_steps), 0);
  counts integer[];
  by_source jsonb := '{}'::jsonb;
  r record;
  who uuid;
  src text;
  level integer := 0;
  step jsonb;
  pair integer[];
begin
  if total < 2 or total > 8 then return null; end if;
  counts := array_fill(0, array[total]);
  for r in
    select e.visitor, e.kind, e.name, e.source from public.site_events e
    where e.site_id = p_site
      and e.at >= ((now() at time zone 'Europe/Paris')::date - (p_days - 1))::timestamp at time zone 'Europe/Paris'
    order by e.visitor, e.at, e.id
  loop
    if r.visitor is distinct from who then
      who := r.visitor; src := r.source; level := 0;
    end if;
    while level < total loop
      step := p_steps -> level;
      exit when not (step ->> 't' = 'v' or (r.kind = step ->> 't' and (
        r.name = step ->> 'v' or (step ->> 't' = 'p' and right(step ->> 'v', 1) = '*' and starts_with(r.name, left(step ->> 'v', -1))))));
      level := level + 1;
      counts[level] := counts[level] + 1;
      if level = 1 or level = total then
        pair := array[coalesce((by_source -> src ->> 0)::integer, 0), coalesce((by_source -> src ->> 1)::integer, 0)];
        if level = 1 then pair[1] := pair[1] + 1; else pair[2] := pair[2] + 1; end if;
        by_source := jsonb_set(by_source, array[src], to_jsonb(pair));
      end if;
      -- "Any visit" doesn't use up the event: that same page can be the next step.
      exit when step ->> 't' <> 'v';
    end loop;
  end loop;
  return jsonb_build_object('counts', to_jsonb(counts), 'sources', coalesce((
    select jsonb_agg(x) from (select key as name, (value ->> 0)::integer as n, (value ->> 1)::integer as done
      from jsonb_each(by_source) order by 2 desc, 1 limit 6) x), '[]'));
end $$;
revoke execute on function public.stats_funnel(uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.stats_funnel(uuid, integer, jsonb) to service_role;

select cron.schedule('site-stats-cleanup', '40 3 * * *',
  $$ delete from public.site_events where at < now() - interval '90 days' $$);
