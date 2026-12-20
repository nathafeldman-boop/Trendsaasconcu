-- Pages sent to the Google Indexing API (app/api/indexing), each once.
create table if not exists public.google_indexing (
  url text primary key,
  sent_at timestamptz not null default now()
);
alter table public.google_indexing enable row level security;

-- Every day at 9:05 UTC: after midnight Pacific, when Google's daily Indexing API quota resets.
select cron.unschedule('google-indexing') where exists (select 1 from cron.job where jobname = 'google-indexing');
select cron.schedule(
  'google-indexing',
  '5 9 * * *',
  $$ select net.http_get(url := 'https://www.saasfounder.eu/api/indexing', timeout_milliseconds := 290000) $$
);

-- Secrets the server reads with the service role (e.g. google_indexing_key
-- when GOOGLE_INDEXING_KEY isn't set on Vercel). No policies: invisible to clients.
create table if not exists public.app_secrets (
  name text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from anon, authenticated;
