-- Every 5 minutes: answers the messages the assistant couldn't answer on the spot.
select cron.schedule('contact-agent', '*/5 * * * *', $$ select net.http_get(url := 'https://www.saasfounder.eu/api/contact/agent', timeout_milliseconds := 58000) $$);
