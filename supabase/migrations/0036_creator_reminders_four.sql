-- A fourth reminder run at 9:00 Paris time (8 UTC in winter), used only on
-- boosted days (app/api/creators/reminders).
select cron.unschedule('creator-reminders') where exists (select 1 from cron.job where jobname = 'creator-reminders');
select cron.schedule(
  'creator-reminders',
  '0 8,10,16,20 * * *',
  $$ select net.http_get(url := 'https://www.saasfounder.fr/api/creators/reminders', timeout_milliseconds := 58000) $$
);
