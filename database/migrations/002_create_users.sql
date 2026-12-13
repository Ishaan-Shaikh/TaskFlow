-- TaskFlow: users table and demo accounts.
-- Passwords are bcrypt hashes (cost 12) for the demo credentials:
--   alex@taskflow.dev  / Password123!  (member)
--   admin@taskflow.dev / Admin12345!   (admin)

create table users (
  id uuid primary key default gen_random_uuid(),
  name varchar(80) not null,
  email varchar(255) not null,
  password_hash text not null,
  role varchar(20) not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_name_not_blank check (char_length(btrim(name)) > 0),
  constraint users_email_not_blank check (char_length(btrim(email)) > 0),
  constraint users_role_check check (role in ('member', 'admin'))
);

create unique index users_email_lower_unique_idx on users (lower(email));
create index users_role_idx on users (role);
create index users_created_at_idx on users (created_at desc);

create trigger users_set_updated_at
before update on users
for each row
execute function set_updated_at();

insert into users (id, name, email, password_hash, role) values
  (
    '20000000-0000-4000-8000-000000000001',
    'Alex Morgan',
    'alex@taskflow.dev',
    '$2b$12$G5.OWnmbodRduNDSpiVP9.LPvZK/WZnQF0zNXqskGJfSd0i7KExlm',
    'member'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Avery Stone',
    'admin@taskflow.dev',
    '$2b$12$bKGLPMzOfhtL8wVUQV.hfeMKhkHg0f3aoFsqpmnm730x7UyMvphfy',
    'admin'
  )
on conflict do nothing;
