-- Rewriting a published SEO page in place: the page stays online (same URL,
-- same publication date) while the generator writes a better version.
alter table public.seo_pages add column if not exists refresh_requested_at timestamptz;
create index if not exists seo_pages_refresh_idx on public.seo_pages (refresh_requested_at)
  where refresh_requested_at is not null;
