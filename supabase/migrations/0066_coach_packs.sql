-- Packs of coach questions, bought once on top of the 3-month plan. They are
-- used after the month's free ones and don't reset. Server only (service role).
create table if not exists public.coach_packs (
  session_id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  questions integer not null check (questions > 0),
  amount_cents integer not null,
  created_at timestamptz not null default now()
);
create index if not exists coach_packs_user_id_idx on public.coach_packs (user_id);
create table if not exists public.coach_balances (
  user_id uuid primary key references auth.users (id) on delete cascade,
  questions integer not null default 0 check (questions >= 0)
);
alter table public.coach_packs enable row level security;
alter table public.coach_balances enable row level security;
revoke all on public.coach_packs, public.coach_balances from anon, authenticated;
grant select on public.coach_balances to authenticated;
create policy "Members read their own coach balance" on public.coach_balances for select to authenticated using ((select auth.uid()) = user_id);

-- The webhook and the success page both call this: a session counts once.
create or replace function public.grant_coach_pack(p_session text, p_user_id uuid, p_questions integer, p_amount integer)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into public.coach_packs (session_id, user_id, questions, amount_cents)
  values (p_session, p_user_id, p_questions, p_amount) on conflict (session_id) do nothing;
  if not found then return false; end if;
  insert into public.coach_balances (user_id, questions) values (p_user_id, p_questions)
  on conflict (user_id) do update set questions = coach_balances.questions + excluded.questions;
  return true;
end $$;

-- One question: the month's first, then the bought ones. Null when none is left.
create or replace function public.take_coach_question(p_user_id uuid, p_limit integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare used integer; rest integer;
begin
  used := public.take_coach_credit(p_user_id, p_limit);
  if used is not null then
    select questions into rest from public.coach_balances where user_id = p_user_id;
    return jsonb_build_object('source', 'month', 'left', p_limit - used + coalesce(rest, 0));
  end if;
  update public.coach_balances set questions = questions - 1 where user_id = p_user_id and questions > 0 returning questions into rest;
  if not found then return null; end if;
  return jsonb_build_object('source', 'bought', 'left', rest);
end $$;

create or replace function public.give_back_coach_question(p_user_id uuid, p_source text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_source = 'bought' then
    update public.coach_balances set questions = questions + 1 where user_id = p_user_id;
  else
    perform public.give_back_coach_credit(p_user_id);
  end if;
end $$;

revoke execute on function public.grant_coach_pack(text, uuid, integer, integer), public.take_coach_question(uuid, integer), public.give_back_coach_question(uuid, text) from public, anon, authenticated;
grant execute on function public.grant_coach_pack(text, uuid, integer, integer), public.take_coach_question(uuid, integer), public.give_back_coach_question(uuid, text) to service_role;
