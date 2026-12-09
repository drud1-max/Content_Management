create table public.admins (user_id text primary key);
alter table public.admins enable row level security;
grant select on public.admins to authenticated;
create policy "admins_see_self" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

create policy "admin_select_all" on content for select to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy "admin_update_all" on content for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy "admin_delete_all" on content for delete to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

drop policy "signed-in insert own" on content;
drop policy "signed-in update own" on content;
create policy "contributor_insert_draft" on content for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'draft');
create policy "contributor_update_own_draft" on content for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and status = 'draft');-- admin role

