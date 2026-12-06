-- Requests for the 48-hour guarantee. Made from the member area, which
-- checks the conditions before accepting one (lib/refund/eligibility.ts);
-- an admin then refunds in Stripe. One request per account.
--
-- No RLS policies on purpose: only the server (service role) reads and
-- writes this table.

create table if not exists public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  purchase_at timestamptz not null,
  plan text,
  videos jsonb not null,
  checks jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'refunded', 'refused')),
  decided_at timestamptz,
  note text
);

alter table public.refund_requests enable row level security;
revoke all on public.refund_requests from anon, authenticated;
