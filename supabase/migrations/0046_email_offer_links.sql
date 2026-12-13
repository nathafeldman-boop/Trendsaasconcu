-- One random token per recipient of the -20 % email (app/api/checkout/offre).
-- Read only by the server (service role): no policies.
create table if not exists public.email_offer_links (
  token uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  campaign text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.email_offer_links enable row level security;
create index if not exists email_offer_links_user on public.email_offer_links(user_id);
