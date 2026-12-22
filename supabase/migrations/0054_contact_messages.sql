-- Messages sent from the "Contacte-nous" bubble (onboarding and member area).
-- Written by the server (service role), read and marked handled by admins.
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  context text not null,
  topic text not null,
  message text,
  email text,
  user_id uuid references auth.users (id) on delete set null,
  page text,
  handled_at timestamptz
);
alter table public.contact_messages enable row level security;
drop policy if exists "admins read contact messages" on public.contact_messages;
create policy "admins read contact messages" on public.contact_messages for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
drop policy if exists "admins update contact messages" on public.contact_messages;
create policy "admins update contact messages" on public.contact_messages for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
grant select, update on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
