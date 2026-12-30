-- Members whose renewal was refused: one email a day until they pay
-- (lib/stripe/renewal-reminders.ts). One row per member; `token` is the pay
-- and stop link, `checked_on` the Paris day Stripe was last asked.
create table if not exists public.renewal_reminders (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  subscription_id text not null,
  checked_on date,
  sent_count integer not null default 0,
  last_sent_at timestamptz,
  stopped_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.renewal_reminders enable row level security;
revoke all on public.renewal_reminders from anon, authenticated;
