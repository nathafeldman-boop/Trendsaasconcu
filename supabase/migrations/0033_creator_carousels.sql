-- Carousels (TikTok photo posts) are paid less than videos: each post records its format.
alter table public.creator_videos add column if not exists format text not null default 'video' check (format in ('video', 'carousel'));
