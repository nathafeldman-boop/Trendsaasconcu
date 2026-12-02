-- Instagram doesn't let a site read reel views: creators enter their own,
-- and the admin checks them. Set when the creator declared the current count.
alter table public.creator_videos add column if not exists views_declared_at timestamptz;
