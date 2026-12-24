-- Once a day, after Google's morning update.
select cron.unschedule('search-console') where exists (select 1 from cron.job where jobname = 'search-console');
select cron.schedule(
  'search-console',
  '20 9 * * *',
  $$ select net.http_get(url := 'https://www.saasfounder.eu/api/seo/search-console', timeout_milliseconds := 58000) $$
);
