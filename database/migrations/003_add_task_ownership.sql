-- TaskFlow: task ownership.
-- Existing demo tasks belong to Alex; every task now requires an owner.

alter table tasks add column user_id uuid;

update tasks
set user_id = '20000000-0000-4000-8000-000000000001'
where user_id is null;

alter table tasks alter column user_id set not null;

alter table tasks
  add constraint tasks_user_id_fkey
  foreign key (user_id) references users (id) on delete cascade;

create index tasks_user_id_idx on tasks (user_id);
create index tasks_user_id_status_idx on tasks (user_id, status);
create index tasks_user_id_due_date_idx on tasks (user_id, due_date);
