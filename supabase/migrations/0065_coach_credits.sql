-- The 3-month plan gets a few coach questions a month. They are counted here,
-- next to the month's AI spend, and only by the server (service role).
alter table public.ai_usage add column if not exists coach_questions integer not null default 0;

-- Takes one question in a single statement, so two tabs can't share the last
-- one. Returns how many are used, or null when none is left.
create or replace function public.take_coach_credit(p_user_id uuid, p_limit integer)
returns integer
language sql
security definer
set search_path = public
as $$
  insert into public.ai_usage (user_id, month, coach_questions)
  select p_user_id, to_char(now() at time zone 'utc', 'YYYY-MM'), 1
  where p_limit > 0
  on conflict (user_id, month) do update
    set coach_questions = ai_usage.coach_questions + 1, updated_at = now()
    where ai_usage.coach_questions < p_limit
  returning coach_questions;
$$;

-- The coach didn't answer: the question is given back.
create or replace function public.give_back_coach_credit(p_user_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.ai_usage set coach_questions = greatest(0, coach_questions - 1)
  where user_id = p_user_id and month = to_char(now() at time zone 'utc', 'YYYY-MM');
$$;

revoke execute on function public.take_coach_credit(uuid, integer) from public, anon, authenticated;
revoke execute on function public.give_back_coach_credit(uuid) from public, anon, authenticated;
grant execute on function public.take_coach_credit(uuid, integer) to service_role;
grant execute on function public.give_back_coach_credit(uuid) to service_role;
