-- Formats can point to the original TikTok / Instagram post (shown with the
-- platform's own player) instead of a copy stored in our bucket.
alter table public.viral_formats add column if not exists source_url text;
alter table public.viral_formats alter column video_path drop not null;
-- Still image for the catalog card when the video itself isn't stored.
alter table public.viral_formats add column if not exists poster_path text;
