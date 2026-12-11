-- Locked tasks (set for the day) can only be ticked; automatic ones can't be touched at all.
-- Changes made directly as postgres (SQL editor) are not blocked.
alter table public.admin_tasks add column if not exists locked boolean not null default false;
alter table public.admin_tasks add column if not exists auto text;

create or replace function public.admin_tasks_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.locked or old.auto is not null then raise exception 'task_locked'; end if;
    return old;
  end if;
  if old.auto is not null then raise exception 'task_auto'; end if;
  if old.locked and (new.title is distinct from old.title or new.detail is distinct from old.detail or new.owner is distinct from old.owner
                     or new.due is distinct from old.due or new.locked is distinct from old.locked or new.auto is distinct from old.auto) then
    raise exception 'task_locked';
  end if;
  return new;
end;
$$;
drop trigger if exists admin_tasks_guard on public.admin_tasks;
create trigger admin_tasks_guard before update or delete on public.admin_tasks
  for each row when (current_user <> 'postgres') execute function public.admin_tasks_guard();
