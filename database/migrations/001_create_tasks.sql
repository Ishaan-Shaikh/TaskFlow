-- TaskFlow: tasks table
-- Module 3 baseline. Ownership columns are added in Module 4 with users/auth.

create table tasks (
  id uuid primary key default gen_random_uuid(),
  title varchar(120) not null,
  description text not null default '',
  status varchar(20) not null default 'todo',
  priority varchar(10) not null default 'medium',
  category varchar(40) not null default 'Design',
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_title_not_blank check (char_length(btrim(title)) > 0),
  constraint tasks_status_check check (status in ('todo', 'in-progress', 'done')),
  constraint tasks_priority_check check (priority in ('low', 'medium', 'high')),
  constraint tasks_category_check check (
    category in ('Design', 'Development', 'Marketing', 'Research', 'Personal')
  ),
  constraint tasks_completed_at_check check (
    (status = 'done' and completed_at is not null)
    or (status <> 'done' and completed_at is null)
  )
);

create index tasks_status_idx on tasks (status);
create index tasks_priority_idx on tasks (priority);
create index tasks_category_idx on tasks (category);
create index tasks_due_date_idx on tasks (due_date);
create index tasks_created_at_idx on tasks (created_at desc);
create index tasks_status_due_date_idx on tasks (status, due_date);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
before update on tasks
for each row
execute function set_updated_at();
