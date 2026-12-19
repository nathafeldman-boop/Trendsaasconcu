-- Pages sent to the Google Indexing API (app/api/indexing), each once.
create table if not exists public.google_indexing (
  url text primary key,
  sent_at timestamptz not null default now()
);
alter table public.google_indexing enable row level security;

-- Every day at 7:20 UTC, after the night's generated pages.
select cron.unschedule('google-indexing') where exists (select 1 from cron.job where jobname = 'google-indexing');
select cron.schedule(
  'google-indexing',
  '20 7 * * *',
  $$ select net.http_get(url := 'https://www.saasfounder.eu/api/indexing', timeout_milliseconds := 290000) $$
);
