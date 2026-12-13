-- The creators' reminder agent runs at 12:00, 19:00 and 22:00 Paris time.
-- Called at both the winter and summer UTC hours; the route acts only when
-- the Paris hour is 12, 19 or 22 (app/api/creators/reminders).
select cron.unschedule('creator-reminders') where exists (select 1 from cron.job where jobname = 'creator-reminders');
select cron.schedule(
  'creator-reminders',
  '0 10,11,17,18,20,21 * * *',
  $$ select net.http_get(url := 'https://www.saasfounder.fr/api/creators/reminders', timeout_milliseconds := 58000) $$
);
