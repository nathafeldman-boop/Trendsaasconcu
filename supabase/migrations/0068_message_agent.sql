-- The assistant that answers « Contacte-nous » messages (lib/contact/agent.ts).
-- Written by the server only; admins read it with the message.
alter table public.contact_messages
  add column if not exists reply jsonb,               -- { title, body, steps, category }
  add column if not exists replied_at timestamptz,
  add column if not exists needs_team text,           -- why the team must look, null when it's settled
  add column if not exists agent_at timestamptz,      -- last time the assistant took it
  add column if not exists agent_tries smallint not null default 0;
create index if not exists contact_messages_waiting on public.contact_messages (created_at) where handled_at is null and replied_at is null;
-- Messages written by the assistant say so in the member's space.
alter table public.member_messages add column if not exists from_assistant boolean not null default false;

-- Takes the waiting messages of one sender so that two runs never answer twice.
create or replace function public.claim_contact_messages(p_id uuid) returns setof public.contact_messages
language sql security definer set search_path = '' as $$
  with target as (select user_id from public.contact_messages where id = p_id),
  taken as (
    select m.id from public.contact_messages m
    where (m.id = p_id or m.user_id = (select user_id from target))
      and m.handled_at is null and m.replied_at is null and m.needs_team is null and m.agent_tries < 3
      and (m.agent_at is null or m.agent_at < now() - interval '2 minutes')
    for update skip locked)
  update public.contact_messages m set agent_at = now(), agent_tries = m.agent_tries + 1
  from taken where m.id = taken.id returning m.*;
$$;
revoke all on function public.claim_contact_messages(uuid) from public, anon, authenticated;
grant execute on function public.claim_contact_messages(uuid) to service_role;
