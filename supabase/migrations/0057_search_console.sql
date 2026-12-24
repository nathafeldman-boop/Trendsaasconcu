-- What Google Search Console reports for saasfounder.eu, one row per report
-- and per run (app/api/seo/search-console). Server only: no policies.
create table if not exists public.search_console (
  id bigint generated always as identity primary key,
  fetched_at timestamptz not null default now(),
  site text not null,
  report text not null,
  data jsonb not null
);
create index if not exists search_console_recent_idx on public.search_console (report, fetched_at desc);
alter table public.search_console enable row level security;
revoke all on public.search_console from anon, authenticated;
