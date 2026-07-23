-- Project Estimation Tool — run in Supabase SQL editor
-- Optional: relax RLS for a personal anon-key app (adjust for production).

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  start_date date,
  end_date date,
  created_at timestamptz default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  name text not null,
  color text default '#ff3d3d',
  order_index integer default 0,
  collapsed boolean default false,
  created_at timestamptz default now()
);

create table if not exists subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete cascade,
  name text not null,
  start_date date not null,
  end_date date not null,
  progress integer default 0 check (progress >= 0 and progress <= 100),
  order_index integer default 0,
  color text,
  created_at timestamptz default now()
);

create table if not exists subtask_dependencies (
  id uuid primary key default gen_random_uuid(),
  from_subtask_id uuid references subtasks(id) on delete cascade,
  to_subtask_id uuid references subtasks(id) on delete cascade,
  unique(from_subtask_id, to_subtask_id)
);

create table if not exists resources (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  name text not null
);

create table if not exists subtask_resources (
  id uuid primary key default gen_random_uuid(),
  subtask_id uuid references subtasks(id) on delete cascade,
  resource_id uuid references resources(id) on delete cascade
);

create index if not exists tasks_project_id_idx on tasks(project_id);
create index if not exists subtasks_task_id_idx on subtasks(task_id);
create index if not exists subtask_dependencies_from_idx on subtask_dependencies(from_subtask_id);
create index if not exists subtask_dependencies_to_idx on subtask_dependencies(to_subtask_id);
create index if not exists subtask_resources_subtask_id_idx on subtask_resources(subtask_id);
create index if not exists subtask_resources_resource_id_idx on subtask_resources(resource_id);

alter table projects enable row level security;
alter table tasks enable row level security;
alter table subtasks enable row level security;
alter table subtask_dependencies enable row level security;
alter table resources enable row level security;
alter table subtask_resources enable row level security;

create policy "allow all projects" on projects for all using (true) with check (true);
create policy "allow all tasks" on tasks for all using (true) with check (true);
create policy "allow all subtasks" on subtasks for all using (true) with check (true);
create policy "allow all subtask_dependencies" on subtask_dependencies for all using (true) with check (true);
create policy "allow all resources" on resources for all using (true) with check (true);
create policy "allow all subtask_resources" on subtask_resources for all using (true) with check (true);
