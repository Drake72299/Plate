create table if not exists goals (
  owner text not null,
  stage text not null default 'production',
  calories integer not null default 2200,
  protein_g integer not null default 160,
  carbs_g integer not null default 220,
  fat_g integer not null default 70,
  updated_at timestamptz not null default now(),
  primary key (owner, stage)
);

create table if not exists meal_entries (
  id text primary key,
  owner text not null,
  stage text not null default 'production',
  entry_date date not null,
  meal_slot text not null,
  name text not null,
  calories integer not null,
  protein_g real not null,
  carbs_g real not null,
  fat_g real not null,
  created_at timestamptz not null default now()
);

create index if not exists meal_entries_owner_date
  on meal_entries (owner, stage, entry_date);

create table if not exists meal_plans (
  id text primary key,
  owner text not null,
  stage text not null default 'production',
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists meal_plan_items (
  id text primary key,
  plan_id text not null references meal_plans (id) on delete cascade,
  meal_slot text not null,
  name text not null,
  calories integer not null,
  protein_g real not null,
  carbs_g real not null,
  fat_g real not null,
  sort_order integer not null default 0
);

create index if not exists meal_plan_items_plan
  on meal_plan_items (plan_id);

create table if not exists workout_templates (
  id text primary key,
  owner text not null,
  stage text not null default 'production',
  name text not null,
  focus text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists workout_exercises (
  id text primary key,
  template_id text not null references workout_templates (id) on delete cascade,
  name text not null,
  sets integer not null default 3,
  reps text not null default '8-12',
  sort_order integer not null default 0
);

create index if not exists workout_exercises_template
  on workout_exercises (template_id);

create table if not exists workout_logs (
  id text primary key,
  owner text not null,
  stage text not null default 'production',
  entry_date date not null,
  name text not null,
  focus text not null default '',
  duration_min integer,
  notes text not null default '',
  completed boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists workout_logs_owner_date
  on workout_logs (owner, stage, entry_date);

create table if not exists workout_log_sets (
  id text primary key,
  log_id text not null references workout_logs (id) on delete cascade,
  exercise_name text not null,
  sets_completed integer not null,
  reps text not null,
  weight_lbs real,
  sort_order integer not null default 0
);

create index if not exists workout_log_sets_log
  on workout_log_sets (log_id);
