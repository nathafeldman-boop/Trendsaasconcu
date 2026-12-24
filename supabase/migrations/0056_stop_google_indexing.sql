-- Google keeps its Indexing API for job offers and livestreams: ordinary
-- pages are found through the sitemaps. The table stays as a log.
select cron.unschedule('google-indexing') where exists (select 1 from cron.job where jobname = 'google-indexing');
