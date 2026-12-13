-- Automatic paywall reminder (app/api/checkout/relance): one email with -20 %
-- for 48 h, an hour after someone left the plans page without paying.
alter table public.email_offer_links add column if not exists coupon text not null default 'SF_EMAIL20_DEC13';

create or replace function public.paywall_relance_candidates()
returns table (user_id uuid, email text, first_name text)
language sql security definer set search_path = public as $$
  select p.id, p.email, p.first_name
  from profiles p
  where not coalesce(p.has_access, false)
    and not coalesce(p.is_admin, false)
    and p.email is not null
    and exists (
      select 1 from events e
      where e.user_id = p.id
        and e.created_at > now() - interval '48 hours'
        and (e.name = 'pricing_viewed' or (e.name = 'onboarding_step' and e.props->>'step' = 'plans'))
    )
    and not exists (select 1 from events e where e.user_id = p.id and e.created_at > now() - interval '1 hour')
    and (p.last_seen_at is null or p.last_seen_at < now() - interval '1 hour')
    and not exists (select 1 from email_offer_links l where l.user_id = p.id)
  limit 100;
$$;
revoke all on function public.paywall_relance_candidates() from public, anon, authenticated;

select cron.unschedule('paywall-relance') where exists (select 1 from cron.job where jobname = 'paywall-relance');
select cron.schedule(
  'paywall-relance',
  '15 * * * *',
  $$ select net.http_get(url := 'https://www.saasfounder.fr/api/checkout/relance', timeout_milliseconds := 58000) $$
);
