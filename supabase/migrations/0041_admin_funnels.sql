-- /admin modules.
-- A person is one browser: its anon_id, or for server-side events (Stripe
-- opened, payment) the anon_id that account was seen with, else the account.

-- The visit → paid funnel. p_steps is the ordered list of steps, each one
-- or more keys separated by "|": "page_view", "step:<onboarding id>" or an
-- event name. Each person counts up to the furthest step reached in the
-- period; "stopped" is how many stopped exactly there.
create or replace function public.admin_visit_funnel(p_days integer, p_steps text[])
returns table (idx integer, reached bigint, stopped bigint)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;

  return query
  with since as (select now() - make_interval(days => least(greatest(p_days, 1), 90)) as t),
  ua as (
    select e.user_id, min(e.anon_id::text) as anon
    from public.events e
    where e.user_id is not null and e.anon_id is not null
    group by e.user_id
  ),
  ev as (
    select coalesce(e.anon_id::text, ua.anon, e.user_id::text) as who,
           case when e.name = 'onboarding_step' then 'step:' || (e.props ->> 'step') else e.name end as k
    from public.events e
    left join ua on ua.user_id = e.user_id
    where e.created_at >= (select t from since)
  ),
  steps as (
    select s.i::integer as i, string_to_array(p_steps[s.i], '|') as keys
    from generate_subscripts(p_steps, 1) as s(i)
  ),
  best as (
    select ev.who, max(steps.i) as far
    from ev join steps on ev.k = any (steps.keys)
    where ev.who is not null
    group by ev.who
  )
  select steps.i,
         (select count(*) from best where best.far >= steps.i),
         (select count(*) from best where best.far = steps.i)
  from steps
  order by steps.i;
end;
$$;

revoke all on function public.admin_visit_funnel(integer, text[]) from public, anon;
grant execute on function public.admin_visit_funnel(integer, text[]) to authenticated;

-- Per Paris day: visitors, sign-ups, pricing page, plan clicks, Stripe
-- opened, payments and revenue, to spot the bad days.
create or replace function public.admin_daily_stats(p_days integer default 30)
returns table (day date, visitors bigint, signups bigint, pricing bigint, clicks bigint, stripe bigint, payments bigint, revenue numeric)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;

  return query
  with days as (
    select generate_series(
      (now() at time zone 'Europe/Paris')::date - (least(greatest(p_days, 1), 90) - 1),
      (now() at time zone 'Europe/Paris')::date,
      interval '1 day'
    )::date as day
  ),
  ua as (
    select e.user_id, min(e.anon_id::text) as anon
    from public.events e
    where e.user_id is not null and e.anon_id is not null
    group by e.user_id
  ),
  ev as (
    select (e.created_at at time zone 'Europe/Paris')::date as day,
           case when e.name = 'onboarding_step' then 'step:' || (e.props ->> 'step') else e.name end as k,
           coalesce(e.anon_id::text, ua.anon, e.user_id::text) as who,
           e.props
    from public.events e
    left join ua on ua.user_id = e.user_id
    where e.created_at >= now() - make_interval(days => least(greatest(p_days, 1), 90) + 1)
      and (e.name in ('page_view', 'pricing_viewed', 'checkout_clicked', 'terms_accepted', 'payment_completed')
           or (e.name = 'onboarding_step' and e.props ->> 'step' = 'plans'))
  ),
  su as (
    select (p.created_at at time zone 'Europe/Paris')::date as day, count(*) as n
    from public.profiles p
    where p.created_at >= now() - make_interval(days => least(greatest(p_days, 1), 90) + 1)
      and not coalesce(p.is_admin, false)
    group by 1
  )
  select d.day,
         (select count(distinct ev.who) from ev where ev.day = d.day and ev.k = 'page_view'),
         coalesce((select su.n from su where su.day = d.day), 0),
         (select count(distinct ev.who) from ev where ev.day = d.day and ev.k in ('pricing_viewed', 'step:plans')),
         (select count(distinct ev.who) from ev where ev.day = d.day and ev.k = 'checkout_clicked'),
         (select count(distinct ev.who) from ev where ev.day = d.day and ev.k = 'terms_accepted'),
         (select count(*) from ev where ev.day = d.day and ev.k = 'payment_completed'),
         coalesce((select sum((ev.props ->> 'amount')::numeric) from ev where ev.day = d.day and ev.k = 'payment_completed'), 0)
  from days d
  order by d.day desc;
end;
$$;

revoke all on function public.admin_daily_stats(integer) from public, anon;
grant execute on function public.admin_daily_stats(integer) to authenticated;
