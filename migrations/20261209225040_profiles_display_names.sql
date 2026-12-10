-- profiles display names


create table if not exists profiles (
  user_id text primary key default auth.uid() references auth."user"(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  updated_at timestamptz not null default now()
);

alter table profiles enable row level security;
grant select, insert, update on profiles to authenticated;

create policy "profile read own" on profiles for select to authenticated
  using (user_id = (select auth.uid()));
create policy "profile insert own" on profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "profile update own" on profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.content_set_author()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if tg_op = 'INSERT' then
    new.author_name := (select display_name from public.profiles where user_id = new.owner_id);
  else
    new.owner_id := old.owner_id;
    if pg_trigger_depth() = 1 then
      new.author_name := old.author_name;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.profiles_sync()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  update public.content set author_name = new.display_name where owner_id = new.user_id;
  return new;
end;
$$;

drop trigger if exists profiles_sync_trg on profiles;
create trigger profiles_sync_trg
  after insert or update on profiles
  for each row execute function public.profiles_sync();

drop policy if exists "signed-in insert own" on content;
create policy "signed-in insert own with profile"
  on content for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from profiles where user_id = (select auth.uid()))
  );

alter table content drop column if exists author_email;