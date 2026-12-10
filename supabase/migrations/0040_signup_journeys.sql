-- The sign-up → paying funnel in /admin: every account created in the
-- period, with the onboarding screens and checkout events it reached
-- (any time since), so the page can count each step and name who left where.
create or replace function public.admin_signup_journeys(p_days integer default 7)
returns table (user_id uuid, email text, first_name text, created_at timestamptz, has_access boolean, keys text[])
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
  select p.id,
         p.email,
         p.first_name,
         p.created_at,
         p.has_access,
         coalesce(
           (select array_agg(distinct case when e.name = 'onboarding_step' then 'step:' || (e.props ->> 'step') else e.name end)
            from public.events e
            where e.user_id = p.id
              and (e.name = 'onboarding_step'
                   or e.name in ('pricing_viewed', 'plan_selected', 'checkout_clicked', 'contract_shown', 'contract_signed',
                                 'last_step_shown', 'last_step_pay', 'terms_accepted', 'payment_completed'))),
           '{}'
         )
  from public.profiles p
  where p.created_at >= now() - make_interval(days => least(greatest(p_days, 1), 90))
    and not coalesce(p.is_admin, false)
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_signup_journeys(integer) from public, anon;
grant execute on function public.admin_signup_journeys(integer) to authenticated;
