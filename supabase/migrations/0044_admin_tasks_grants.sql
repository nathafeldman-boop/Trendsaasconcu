-- admin_tasks was created without table grants: row-level security alone
-- doesn't let the signed-in admin read it. Admins only, through RLS.
revoke all on public.admin_tasks from anon;
revoke truncate, references, trigger on public.admin_tasks from authenticated;
grant select, insert, update, delete on public.admin_tasks to authenticated;
