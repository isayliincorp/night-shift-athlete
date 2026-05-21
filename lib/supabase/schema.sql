-- Night Shift Athlete — Supabase Schema
-- Run this in the Supabase SQL editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users (extends Supabase auth.users)
create table if not exists public.users (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  created_at timestamptz default now(),
  profile jsonb default '{}'::jsonb
);
alter table public.users enable row level security;
create policy "Users can read own data" on public.users for select using (auth.uid() = id);
create policy "Users can update own data" on public.users for update using (auth.uid() = id);
create policy "Users can insert own data" on public.users for insert with check (auth.uid() = id);

-- Body logs
create table if not exists public.body_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  date date not null,
  weight_lb numeric(6,2),
  waist_in numeric(5,2),
  neck_in numeric(5,2),
  notes text,
  photo_urls jsonb default '[]'::jsonb,
  created_at timestamptz default now(),
  unique(user_id, date)
);
alter table public.body_logs enable row level security;
create policy "Body logs own data" on public.body_logs for all using (auth.uid() = user_id);

-- Nutrition logs
create table if not exists public.nutrition_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  date date not null,
  meal_slot integer not null default 1,
  food_name text not null,
  calories numeric(8,2) not null default 0,
  protein_g numeric(6,2) not null default 0,
  carbs_g numeric(6,2) not null default 0,
  fat_g numeric(6,2) not null default 0,
  fiber_g numeric(6,2) not null default 0,
  serving_size numeric(8,2) not null default 1,
  serving_unit text not null default 'g',
  source text not null default 'manual',
  created_at timestamptz default now()
);
alter table public.nutrition_logs enable row level security;
create policy "Nutrition logs own data" on public.nutrition_logs for all using (auth.uid() = user_id);
create index on public.nutrition_logs(user_id, date);

-- Workouts
create table if not exists public.workouts (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  session_type text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  notes text,
  total_volume_lb numeric(10,2) default 0,
  duration_mins integer,
  pr_count integer default 0,
  ai_summary text
);
alter table public.workouts enable row level security;
create policy "Workouts own data" on public.workouts for all using (auth.uid() = user_id);
create index on public.workouts(user_id, started_at desc);

-- Workout sets
create table if not exists public.workout_sets (
  id uuid default uuid_generate_v4() primary key,
  workout_id uuid references public.workouts(id) on delete cascade not null,
  user_id uuid references public.users(id) on delete cascade not null,
  exercise_name text not null,
  exercise_id uuid,
  set_number integer not null,
  weight_lb numeric(6,2) not null default 0,
  reps integer not null default 0,
  rir integer not null default 2,
  completed boolean not null default false,
  created_at timestamptz default now()
);
alter table public.workout_sets enable row level security;
create policy "Workout sets own data" on public.workout_sets for all using (auth.uid() = user_id);
create index on public.workout_sets(workout_id);
create index on public.workout_sets(user_id, exercise_name);

-- Exercises
create table if not exists public.exercises (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade,
  name text not null,
  primary_muscle text not null,
  secondary_muscles text[] default '{}',
  equipment text not null default 'barbell',
  instructions text default '',
  is_custom boolean not null default false,
  created_at timestamptz default now()
);
alter table public.exercises enable row level security;
create policy "Exercises read global or own" on public.exercises for select using (user_id is null or auth.uid() = user_id);
create policy "Exercises insert own" on public.exercises for insert with check (auth.uid() = user_id);
create policy "Exercises update own" on public.exercises for update using (auth.uid() = user_id);
create policy "Exercises delete own" on public.exercises for delete using (auth.uid() = user_id);

-- Program sessions
create table if not exists public.program_sessions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  name text not null,
  focus text not null default '',
  session_type text not null,
  exercises jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);
alter table public.program_sessions enable row level security;
create policy "Program sessions own data" on public.program_sessions for all using (auth.uid() = user_id);

-- Documents
create table if not exists public.documents (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  filename text not null,
  file_url text not null default '',
  extracted_text text,
  processed_json jsonb,
  is_active boolean not null default false,
  upload_date timestamptz default now()
);
alter table public.documents enable row level security;
create policy "Documents own data" on public.documents for all using (auth.uid() = user_id);

-- AI Conversations
create table if not exists public.ai_conversations (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  title text not null default 'New conversation',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.ai_conversations enable row level security;
create policy "AI conversations own data" on public.ai_conversations for all using (auth.uid() = user_id);

-- AI Messages
create table if not exists public.ai_messages (
  id uuid default uuid_generate_v4() primary key,
  conversation_id uuid references public.ai_conversations(id) on delete cascade not null,
  user_id uuid references public.users(id) on delete cascade not null,
  role text not null check (role in ('user','assistant','system')),
  content text not null,
  created_at timestamptz default now()
);
alter table public.ai_messages enable row level security;
create policy "AI messages own data" on public.ai_messages for all using (auth.uid() = user_id);
create index on public.ai_messages(conversation_id, created_at);

-- Daily check-ins
create table if not exists public.daily_checkins (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  date date not null,
  sleep_hours numeric(4,2),
  sleep_quality integer check (sleep_quality between 1 and 5),
  fatigue integer check (fatigue between 1 and 5),
  mood integer check (mood between 1 and 5),
  steps integer,
  supplement_log jsonb default '{}'::jsonb,
  unique(user_id, date)
);
alter table public.daily_checkins enable row level security;
create policy "Daily checkins own data" on public.daily_checkins for all using (auth.uid() = user_id);

-- Supplement stack
create table if not exists public.supplement_stack (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  name text not null,
  dose_mg numeric(8,2),
  timing text not null default 'with_meals',
  is_active boolean not null default true
);
alter table public.supplement_stack enable row level security;
create policy "Supplement stack own data" on public.supplement_stack for all using (auth.uid() = user_id);

-- Storage bucket for progress photos
insert into storage.buckets (id, name, public) values ('progress-photos', 'progress-photos', false) on conflict do nothing;
create policy "Progress photos upload own" on storage.objects for insert with check (auth.uid()::text = (storage.foldername(name))[1]);
create policy "Progress photos read own" on storage.objects for select using (auth.uid()::text = (storage.foldername(name))[1]);
create policy "Progress photos delete own" on storage.objects for delete using (auth.uid()::text = (storage.foldername(name))[1]);
