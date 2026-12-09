alter table content enable row level security;

grant select on content to anon;

create policy "guests read published content"
  on content for select
  to anon
  using (status = 'published');-- content guest read

