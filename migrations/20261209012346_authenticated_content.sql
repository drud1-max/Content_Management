alter table content
  add column if not exists owner_id text default auth.uid()
  references auth."user"(id) on delete set null;

grant select, insert, update, delete on content to authenticated;

create policy "signed-in read published or own"
  on content for select to authenticated
  using (status = 'published' or owner_id = (select auth.uid()));

create policy "signed-in insert own"
  on content for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "signed-in update own"
  on content for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "signed-in delete own"
  on content for delete to authenticated
  using (owner_id = (select auth.uid()));-- authenticated content

