-- The paywall reminder also emails failed payments (app/api/checkout/relance):
-- every 15 minutes so the -20 % arrives soon after a refused card.
select cron.alter_job(jobid, schedule := '*/15 * * * *') from cron.job where jobname = 'paywall-relance';
