-- add author name

alter table content add column if not exists author_name text;

create or replace function public.content_set_author()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if tg_op = 'INSERT' then
    new.author_name := (
      select case when name is null or name like '%@%' then null else name end
      from auth."user" where id = new.owner_id
    );
    new.author_email := null;
  else
    new.author_name := old.author_name;
    new.author_email := null;
    new.owner_id := old.owner_id;
  end if;
  return new;
end;
$$;

drop trigger if exists content_set_author_trg on content;
create trigger content_set_author_trg
  before insert or update on content
  for each row execute function public.content_set_author();

drop policy if exists "signed-in update own" on content;
drop policy if exists "signed-in update own drafts" on content;
create policy "signed-in update own drafts"
  on content for update to authenticated
  using (owner_id = (select auth.uid()) and status = 'draft')
  with check (owner_id = (select auth.uid()) and status = 'draft');

drop policy if exists "signed-in delete own" on content;
drop policy if exists "signed-in delete own drafts" on content;
create policy "signed-in delete own drafts"
  on content for delete to authenticated
  using (owner_id = (select auth.uid()) and status = 'draft');

update content set author_email = null;