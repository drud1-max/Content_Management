create table if not exists content (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  status text not null default 'draft'
    check (status in ('draft','published','archived')),
  author_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);-- create content table

