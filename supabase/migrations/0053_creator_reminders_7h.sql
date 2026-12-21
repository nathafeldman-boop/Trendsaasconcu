-- Creator reminders every ~7 hours while awake: 9:00, 16:00 and 23:00 Paris
-- (both UTC offsets covered; the route ignores the off-hour calls).
select cron.alter_job(
  (select jobid from cron.job where jobname = 'creator-reminders'),
  schedule := '0 7,8,14,15,21,22 * * *'
);
