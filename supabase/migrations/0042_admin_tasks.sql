-- The team to-do list in /admin/todo (Nathanaël, Marceau), admins only.
create table if not exists public.admin_tasks (
  id uuid primary key default gen_random_uuid(),
  owner text not null check (owner in ('nathanael', 'marceau', 'tous')),
  title text not null check (char_length(title) between 1 and 200),
  detail text,
  due date,
  sort integer not null default 0,
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.admin_tasks enable row level security;
create policy "admins read tasks" on public.admin_tasks for select using (public.is_admin());
create policy "admins write tasks" on public.admin_tasks for all using (public.is_admin()) with check (public.is_admin());
