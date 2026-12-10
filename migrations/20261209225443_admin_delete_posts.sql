-- admin delete posts

create policy "admin delete content"
  on content for delete to authenticated
  using (exists (select 1 from admins where user_id = (select auth.uid())));