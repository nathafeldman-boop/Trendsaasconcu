-- Views gained per video and per day (Paris time), so an old video that takes
-- off today counts today. creator_videos only holds each video's current total.
create table if not exists public.creator_views_daily (
  video_id uuid not null references public.creator_videos (id) on delete cascade,
  day date not null,
  gained bigint not null default 0,
  primary key (video_id, day)
);
alter table public.creator_views_daily enable row level security;
revoke all on public.creator_views_daily from anon, authenticated;

-- Every write of a view count (automatic, by an admin, declared by a creator)
-- adds the difference to the day it was read. A first reading goes to the day
-- of the post: those views were not all gained today.
create or replace function public.log_creator_views() returns trigger
language plpgsql set search_path = '' as $$
declare
  delta bigint := new.views - case when tg_op = 'UPDATE' then old.views else 0 end;
  on_day date := (now() at time zone 'Europe/Paris')::date;
begin
  if delta = 0 then return null; end if;
  if tg_op = 'INSERT' or old.views_checked_at is null then
    on_day := least(on_day, (coalesce(new.posted_at, new.created_at) at time zone 'Europe/Paris')::date);
  end if;
  insert into public.creator_views_daily as d (video_id, day, gained) values (new.id, on_day, delta)
  on conflict (video_id, day) do update set gained = d.gained + excluded.gained;
  return null;
end $$;
revoke all on function public.log_creator_views() from public, anon, authenticated;

-- What is already there: no history exists, so it goes to the day of the post
-- (how the dashboard counted until now). Same transaction as the trigger.
lock table public.creator_videos in share row exclusive mode;
insert into public.creator_views_daily (video_id, day, gained)
select id, (coalesce(posted_at, created_at) at time zone 'Europe/Paris')::date, views
from public.creator_videos where views > 0
on conflict do nothing;

drop trigger if exists creator_views_daily on public.creator_videos;
create trigger creator_views_daily after insert or update of views on public.creator_videos
for each row execute function public.log_creator_views();

-- {video id: {day: views gained}} in one value, past the API's 1 000-row limit.
create or replace function public.creator_views_by_day() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(video_id, days), '{}')
  from (select video_id, jsonb_object_agg(day, gained) as days from public.creator_views_daily group by video_id) v
$$;
revoke all on function public.creator_views_by_day() from public, anon, authenticated;
grant execute on function public.creator_views_by_day() to service_role;
