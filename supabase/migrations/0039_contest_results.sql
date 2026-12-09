-- Final leaderboard ranks, written once when a contest ends so the podium
-- doesn't move afterwards (the prize stays a share of the contest earnings,
-- which keep growing with views). Server only.
create table if not exists public.contest_results (
  contest text not null,
  creator_id uuid not null references public.creators (id) on delete cascade,
  rank integer not null,
  prize_pct integer not null,
  created_at timestamptz not null default now(),
  primary key (contest, creator_id)
);
alter table public.contest_results enable row level security;
revoke all on public.contest_results from anon, authenticated;
