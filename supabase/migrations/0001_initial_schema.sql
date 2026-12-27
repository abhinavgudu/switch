-- =============================================================================
-- SwitchReady Initial Database Schema & Row Level Security (PostgreSQL / Supabase)
-- Migration: 0001_initial_schema.sql
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Utility Triggers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. USER & CONFIGURATION
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '',
  avatar_url text,
  current_designation text not null default 'Member Technical',
  current_company text not null default 'ADP India',
  years_of_experience numeric(4,1) not null default 3.5 check (years_of_experience >= 0),
  target_role text not null default 'Software Engineer II / Full Stack Software Engineer',
  target_experience_level text not null default 'Mid-Senior (3-6 years)',
  preferred_locations text[] not null default '{}',
  expected_salary_min integer check (expected_salary_min is null or expected_salary_min >= 0),
  expected_salary_max integer check (expected_salary_max is null or expected_salary_max >= 0),
  salary_currency text not null default 'INR',
  target_switching_date date,
  prep_start_date date not null default current_date,
  strong_technologies text[] not null default array['Java','Spring Boot','Microservices','JavaScript','TypeScript','React','Redux','SQL','AWS','JUnit 5','Selenium','TestNG','Jenkins','Git','Splunk'],
  weak_technologies text[] not null default array['DSA','System Design','Kafka','Kubernetes'],
  preparation_priorities text[] not null default array['DSA','Java Backend','Spring Boot','System Design','React'],
  career_objective text not null default 'Switch to a strong product-based engineering team by strengthening Java backend, full-stack development, DSA, and System Design.',
  is_prep_paused boolean not null default false,
  paused_reason text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint salary_range_valid check (
    expected_salary_min is null or expected_salary_max is null or expected_salary_max >= expected_salary_min
  )
);

create table public.work_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6), -- 0=Sunday .. 6=Saturday
  day_mode text not null check (day_mode in ('wfo', 'wfh', 'weekend_deep', 'weekend_light', 'holiday', 'leave')),
  is_study_day boolean not null default true,
  wake_up_time time not null default '07:00',
  ready_time time not null default '10:00',
  office_start_time time,
  office_end_time time,
  commute_minutes smallint not null default 45 check (commute_minutes between 0 and 240),
  target_study_minutes smallint not null default 120 check (target_study_minutes between 0 and 720),
  preferred_slots jsonb not null default '[]'::jsonb, -- [{start,end,focus}]
  unavailable_slots jsonb not null default '[]'::jsonb, -- [{start,end,label}]
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, day_of_week)
);

create table public.user_schedule_exceptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exception_date date not null,
  day_mode text not null check (day_mode in ('holiday', 'leave', 'wfh', 'wfo', 'paused', 'extra_study')),
  target_study_minutes smallint not null default 0 check (target_study_minutes between 0 and 720),
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, exception_date)
);

create table public.study_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  default_session_minutes smallint not null default 45 check (default_session_minutes between 15 and 180),
  pomodoro_focus_minutes smallint not null default 25 check (pomodoro_focus_minutes between 10 and 90),
  pomodoro_break_minutes smallint not null default 5 check (pomodoro_break_minutes between 2 and 30),
  revision_intervals_days integer[] not null default array[1, 3, 7, 14, 30],
  daily_max_tasks smallint not null default 5 check (daily_max_tasks between 1 and 15),
  light_sunday boolean not null default true,
  theme text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  timezone text not null default 'Asia/Kolkata',
  readiness_weights jsonb not null default '{"syllabus":25,"dsa":20,"questions":15,"system_design":15,"mocks":15,"revision":10}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'career' check (category in ('career', 'syllabus', 'dsa', 'system_design', 'interview', 'project')),
  target_value numeric(10,2),
  current_value numeric(10,2) not null default 0,
  unit text,
  due_date date,
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 2. ROADMAP & SYLLABUS (Curated Global Content)
-- -----------------------------------------------------------------------------
create table public.roadmap_phases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  phase_number smallint not null unique check (phase_number between 1 and 20),
  title text not null,
  subtitle text,
  description text not null,
  start_week smallint not null,
  end_week smallint not null,
  estimated_hours numeric(6,1) not null default 20,
  practical_project text,
  is_published boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.roadmap_weeks (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.roadmap_phases (id) on delete cascade,
  week_number smallint not null unique check (week_number between 1 and 52),
  title text not null,
  focus_summary text,
  estimated_hours numeric(5,1) not null default 12,
  application_milestone text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.technologies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  category text not null check (category in ('backend', 'frontend', 'database', 'dsa', 'system_design', 'cloud_devops', 'testing', 'observability', 'career')),
  description text,
  icon_name text,
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.roadmap_phases (id) on delete cascade,
  week_id uuid references public.roadmap_weeks (id) on delete set null,
  technology_id uuid not null references public.technologies (id) on delete restrict,
  slug text not null unique,
  name text not null,
  description text,
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  week_id uuid references public.roadmap_weeks (id) on delete set null,
  slug text not null unique,
  title text not null,
  overview text not null,
  learning_objectives text[] not null default '{}',
  detailed_explanation text,
  code_example text,
  code_language text,
  practical_exercises text[] not null default '{}',
  common_mistakes text[] not null default '{}',
  prerequisites text[] not null default '{}',
  estimated_minutes integer not null default 60 check (estimated_minutes > 0),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  priority text not null default 'high' check (priority in ('low', 'medium', 'high', 'critical')),
  sort_order smallint not null default 0,
  content_status text not null default 'core' check (content_status in ('complete', 'core', 'outline')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.subtopics (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  title text not null,
  description text,
  estimated_minutes integer not null default 15 check (estimated_minutes > 0),
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (topic_id, title)
);

create table public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.topics (id) on delete cascade,
  technology_id uuid references public.technologies (id) on delete set null,
  title text not null,
  url text not null,
  resource_type text not null default 'docs' check (resource_type in ('docs', 'article', 'video', 'book', 'github', 'practice')),
  is_official boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- User-specific roadmap progress
create table public.user_topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id uuid not null references public.topics (id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'learned', 'needs_revision', 'mastered')),
  confidence_rating smallint check (confidence_rating is null or confidence_rating between 1 and 5),
  mastery_score numeric(5,2) not null default 0 check (mastery_score between 0 and 100),
  revision_notes text,
  last_studied_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, topic_id)
);

create table public.user_subtopic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subtopic_id uuid not null references public.subtopics (id) on delete cascade,
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, subtopic_id)
);

-- -----------------------------------------------------------------------------
-- 3. PLANNER, TASKS, STUDY SESSIONS & CALENDAR
-- -----------------------------------------------------------------------------
create table public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id uuid references public.topics (id) on delete set null,
  subtopic_id uuid references public.subtopics (id) on delete set null,
  technology_id uuid references public.technologies (id) on delete set null,
  title text not null,
  description text,
  expected_outcome text,
  task_type text not null default 'study' check (task_type in ('study', 'dsa', 'revision', 'project', 'test', 'mock', 'notes')),
  scheduled_date date not null,
  start_time time,
  end_time time,
  estimated_minutes integer not null default 45 check (estimated_minutes between 5 and 480),
  actual_minutes integer not null default 0 check (actual_minutes >= 0),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed', 'skipped', 'rescheduled')),
  notes text,
  reflection text,
  rescheduled_from date,
  completed_at timestamptz,
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid references public.study_tasks (id) on delete set null,
  topic_id uuid references public.topics (id) on delete set null,
  started_at timestamptz not null default timezone('utc', now()),
  ended_at timestamptz,
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  mode text not null default 'focus' check (mode in ('focus', 'pomodoro_25', 'pomodoro_50', 'free')),
  reflection text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  event_type text not null default 'blocked' check (event_type in ('office', 'blocked', 'interview', 'mock', 'holiday', 'leave', 'reminder')),
  event_date date not null,
  start_time time,
  end_time time,
  is_all_day boolean not null default false,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 4. QUESTION BANK, ANSWER KEYS & PERSONAL ANSWERS
-- -----------------------------------------------------------------------------
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  technology_id uuid not null references public.technologies (id) on delete restrict,
  subject_id uuid references public.subjects (id) on delete set null,
  topic_id uuid references public.topics (id) on delete set null,
  title text not null,
  description text not null,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  question_type text not null check (question_type in ('mcq', 'conceptual', 'coding', 'scenario', 'debugging', 'system_design', 'behavioural')),
  interview_category text not null default 'technical' check (interview_category in ('core', 'technical', 'architecture', 'problem_solving', 'production', 'behavioural', 'hr')),
  code_example text,
  code_language text,
  follow_up_questions text[] not null default '{}',
  is_published boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Public option text ONLY (correctness lives in protected question_answer_keys)
create table public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  option_label text not null, -- A, B, C, D
  option_text text not null,
  sort_order smallint not null default 0,
  unique (question_id, option_label)
);

-- Protected server-only table: NO direct SELECT policy for clients!
create table public.question_answer_keys (
  question_id uuid primary key references public.questions (id) on delete cascade,
  correct_option_ids uuid[] not null default '{}',
  expected_answer text not null,
  detailed_explanation text not null,
  common_mistakes text[] not null default '{}',
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.question_tags (
  question_id uuid not null references public.questions (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (question_id, tag_id)
);

create table public.question_references (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  title text not null,
  url text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.user_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  answer_text text not null default '',
  personal_explanation text not null default '',
  code_snippet text not null default '',
  personal_notes text not null default '',
  confidence_rating smallint check (confidence_rating is null or confidence_rating between 1 and 5),
  needs_revision boolean not null default false,
  is_draft boolean not null default false,
  last_result text check (last_result is null or last_result in ('correct', 'incorrect', 'self_reviewed')),
  attempted_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, question_id)
);

create table public.answer_history (
  id uuid primary key default gen_random_uuid(),
  user_answer_id uuid not null references public.user_answers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  answer_text text not null,
  personal_explanation text not null default '',
  code_snippet text not null default '',
  confidence_rating smallint,
  saved_at timestamptz not null default timezone('utc', now())
);

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null check (entity_type in ('question', 'topic', 'dsa_problem', 'note')),
  entity_id uuid not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entity_type, entity_id)
);

-- -----------------------------------------------------------------------------
-- 5. DSA PRACTICE TRACKER
-- -----------------------------------------------------------------------------
create table public.coding_problems (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  topic_category text not null, -- Arrays, Strings, Hashing, Two Pointers, ...
  pattern text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  summary text not null,
  constraints_text text,
  example_io text,
  hint text,
  platform text not null default 'Practice',
  external_url text,
  target_time_complexity text,
  target_space_complexity text,
  week_number smallint default 1,
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.coding_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  problem_id uuid not null references public.coding_problems (id) on delete cascade,
  status text not null default 'attempted' check (status in ('unsolved', 'attempted', 'solved', 'needs_revision')),
  brute_force_approach text,
  optimized_approach text,
  solution_code text,
  solution_language text not null default 'java',
  solution_url text,
  time_complexity text,
  space_complexity text,
  mistakes text,
  personal_notes text,
  time_taken_minutes integer check (time_taken_minutes is null or time_taken_minutes >= 0),
  confidence_rating smallint check (confidence_rating is null or confidence_rating between 1 and 5),
  next_revision_date date,
  attempted_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 6. KNOWLEDGE TESTS & ASSESSMENTS
-- -----------------------------------------------------------------------------
create table public.tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade, -- NULL = curated global test
  title text not null,
  description text,
  category text not null,
  technology_id uuid references public.technologies (id) on delete set null,
  difficulty text not null default 'mixed' check (difficulty in ('easy', 'medium', 'hard', 'mixed')),
  duration_minutes smallint not null default 20 check (duration_minutes between 5 and 180),
  negative_marking numeric(4,2) not null default 0 check (negative_marking >= 0),
  randomize_questions boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.test_questions (
  test_id uuid not null references public.tests (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  sort_order smallint not null default 0,
  marks numeric(4,2) not null default 1 check (marks > 0),
  primary key (test_id, question_id)
);

create table public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  test_id uuid not null references public.tests (id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'expired')),
  question_order uuid[] not null default '{}',
  started_at timestamptz not null default timezone('utc', now()),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  time_taken_seconds integer not null default 0 check (time_taken_seconds >= 0),
  total_questions integer not null default 0,
  correct_count integer not null default 0,
  incorrect_count integer not null default 0,
  unattempted_count integer not null default 0,
  score numeric(8,2) not null default 0,
  max_score numeric(8,2) not null default 0,
  accuracy_percent numeric(5,2) not null default 0,
  topic_breakdown jsonb not null default '[]'::jsonb,
  difficulty_breakdown jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.test_responses (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.test_attempts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  selected_option_id uuid references public.question_options (id) on delete set null,
  text_response text,
  marked_for_review boolean not null default false,
  is_correct boolean,
  marks_awarded numeric(6,2) not null default 0,
  updated_at timestamptz not null default timezone('utc', now()),
  unique (attempt_id, question_id)
);

-- -----------------------------------------------------------------------------
-- 7. REVISION ENGINE (Spaced Repetition)
-- -----------------------------------------------------------------------------
create table public.revision_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null check (entity_type in ('topic', 'subtopic', 'question', 'dsa_problem', 'note')),
  entity_id uuid not null,
  title text not null,
  technology_name text,
  reason text not null default 'scheduled' check (reason in ('scheduled', 'low_confidence', 'low_test_score', 'incorrect_answer', 'manual')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  interval_step smallint not null default 0 check (interval_step >= 0),
  revision_count integer not null default 0 check (revision_count >= 0),
  last_studied_at timestamptz,
  next_revision_date date not null default current_date,
  last_confidence smallint check (last_confidence is null or last_confidence between 1 and 5),
  status text not null default 'pending' check (status in ('pending', 'completed', 'snoozed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entity_type, entity_id)
);

create table public.revision_history (
  id uuid primary key default gen_random_uuid(),
  revision_id uuid not null references public.revision_queue (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  confidence_rating smallint not null check (confidence_rating between 1 and 5),
  outcome text not null check (outcome in ('forgot', 'hard', 'good', 'easy')),
  notes text,
  previous_interval_step smallint,
  new_interval_step smallint,
  next_revision_date date not null,
  reviewed_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 8. PERSONAL KNOWLEDGE VAULT (Notes)
-- -----------------------------------------------------------------------------
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  technology_id uuid references public.technologies (id) on delete set null,
  topic_id uuid references public.topics (id) on delete set null,
  question_id uuid references public.questions (id) on delete set null,
  title text not null,
  content_markdown text not null default '',
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  is_bookmarked boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 9. COMPANY PREPARATION
-- -----------------------------------------------------------------------------
create table public.company_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company_name text not null,
  target_role text not null,
  experience_level text,
  location text,
  job_description text,
  required_skills text[] not null default '{}',
  dsa_expectations text,
  system_design_expectations text,
  behavioural_notes text,
  interview_notes text,
  application_url text,
  applied_date date,
  status text not null default 'preparing' check (status in ('researching', 'preparing', 'applied', 'interviewing', 'offer', 'rejected', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.company_interview_rounds (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.company_profiles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  round_number smallint not null,
  round_name text not null,
  round_type text not null default 'technical' check (round_type in ('screening', 'oa', 'dsa', 'system_design', 'lld', 'technical', 'managerial', 'hr')),
  focus_topics text[] not null default '{}',
  scheduled_date date,
  status text not null default 'upcoming' check (status in ('upcoming', 'completed', 'skipped')),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.company_preparation_topics (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.company_profiles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id uuid references public.topics (id) on delete set null,
  question_id uuid references public.questions (id) on delete set null,
  custom_label text,
  source_type text not null default 'role_based_practice' check (source_type in ('verified_experience', 'publicly_reported', 'community_reported', 'role_based_practice', 'ai_generated')),
  source_note text,
  is_prepared boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.question_companies (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  company_name text not null,
  source_type text not null default 'role_based_practice' check (source_type in ('verified_experience', 'publicly_reported', 'community_reported', 'role_based_practice', 'ai_generated')),
  source_url text,
  verification_note text,
  created_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 10. MOCK INTERVIEWS
-- -----------------------------------------------------------------------------
create table public.mock_interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company_id uuid references public.company_profiles (id) on delete set null,
  title text not null,
  interview_type text not null check (interview_type in ('java', 'backend', 'frontend', 'full_stack', 'dsa', 'system_design', 'behavioural')),
  interview_date date not null default current_date,
  duration_minutes smallint not null default 60 check (duration_minutes between 10 and 240),
  overall_score numeric(4,1) check (overall_score is null or overall_score between 0 and 10),
  confidence_rating smallint check (confidence_rating is null or confidence_rating between 1 and 5),
  strengths text,
  weaknesses text,
  feedback text,
  improvement_plan text,
  status text not null default 'planned' check (status in ('planned', 'completed', 'cancelled')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.mock_interview_questions (
  id uuid primary key default gen_random_uuid(),
  mock_interview_id uuid not null references public.mock_interviews (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid references public.questions (id) on delete set null,
  question_text text not null,
  user_answer text,
  self_score smallint check (self_score is null or self_score between 1 and 5),
  notes text,
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 11. NOTIFICATIONS
-- -----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  message text not null,
  notification_type text not null default 'info' check (notification_type in ('study_plan', 'upcoming_task', 'revision_due', 'overdue_task', 'weekly_test', 'mock_interview', 'milestone', 'info')),
  action_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.notification_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  daily_plan_reminder boolean not null default true,
  upcoming_task_alerts boolean not null default true,
  revision_due_alerts boolean not null default true,
  overdue_task_alerts boolean not null default true,
  weekly_test_reminder boolean not null default true,
  mock_interview_reminder boolean not null default true,
  milestone_alerts boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------
create index idx_study_tasks_user_date on public.study_tasks (user_id, scheduled_date);
create index idx_study_tasks_user_status on public.study_tasks (user_id, status);
create index idx_study_sessions_user_started on public.study_sessions (user_id, started_at desc);
create index idx_topics_subject on public.topics (subject_id, sort_order);
create index idx_subtopics_topic on public.subtopics (topic_id, sort_order);
create index idx_user_topic_progress_user on public.user_topic_progress (user_id, status);
create index idx_questions_tech on public.questions (technology_id, difficulty, question_type);
create index idx_questions_topic on public.questions (topic_id);
create index idx_user_answers_user on public.user_answers (user_id, needs_revision);
create index idx_coding_problems_cat on public.coding_problems (topic_category, difficulty);
create index idx_coding_attempts_user on public.coding_attempts (user_id, problem_id, attempted_at desc);
create index idx_test_attempts_user on public.test_attempts (user_id, started_at desc);
create index idx_test_responses_attempt on public.test_responses (attempt_id);
create index idx_revision_queue_user_due on public.revision_queue (user_id, status, next_revision_date);
create index idx_notes_user_updated on public.notes (user_id, is_pinned desc, updated_at desc);
create index idx_bookmarks_user on public.bookmarks (user_id, entity_type);
create index idx_notifications_user_unread on public.notifications (user_id, is_read, created_at desc);
create index idx_company_profiles_user on public.company_profiles (user_id, status);
create index idx_mock_interviews_user on public.mock_interviews (user_id, interview_date desc);

-- -----------------------------------------------------------------------------
-- updated_at triggers
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','work_schedules','user_schedule_exceptions','study_preferences','user_goals',
    'roadmap_phases','roadmap_weeks','technologies','subjects','topics','subtopics',
    'user_topic_progress','user_subtopic_progress','study_tasks','study_sessions','calendar_events',
    'questions','user_answers','coding_problems','coding_attempts','tests','test_attempts',
    'revision_queue','notes','company_profiles','company_interview_rounds','mock_interviews',
    'notification_preferences'
  ] loop
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end;
$$;

-- Archive answer snapshot whenever user updates an existing answer
create or replace function public.archive_user_answer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.answer_text is distinct from new.answer_text
     or old.personal_explanation is distinct from new.personal_explanation
     or old.code_snippet is distinct from new.code_snippet then
    insert into public.answer_history (
      user_answer_id, user_id, question_id, answer_text, personal_explanation, code_snippet, confidence_rating
    ) values (
      old.id, old.user_id, old.question_id, old.answer_text, old.personal_explanation, old.code_snippet, old.confidence_rating
    );
  end if;
  return new;
end;
$$;

create trigger trg_user_answers_archive
before update on public.user_answers
for each row execute function public.archive_user_answer();

-- Auto-initialize profile, work schedule, study preferences & notification preferences on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'Engineer'), '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.study_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.notification_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  -- Default weekly work schedule from SwitchReady spec
  insert into public.work_schedules (user_id, day_of_week, day_mode, is_study_day, wake_up_time, ready_time, office_start_time, office_end_time, commute_minutes, target_study_minutes, preferred_slots)
  values
    -- Sunday: Light Revision
    (new.id, 0, 'weekend_light', true, '08:00', '10:00', null, null, 0, 120,
      '[{"start":"10:00","end":"11:00","focus":"Light Revision"},{"start":"11:15","end":"12:00","focus":"Weekly Test"},{"start":"17:00","end":"17:30","focus":"Progress Review & Planning"}]'::jsonb),
    -- Monday-Wednesday: WFO
    (new.id, 1, 'wfo', true, '07:00', '10:00', '11:30', '20:30', 45, 140,
      '[{"start":"07:20","end":"08:20","focus":"DSA"},{"start":"08:35","end":"09:35","focus":"Main Subject"},{"start":"09:35","end":"09:55","focus":"Revision / Interview Questions"}]'::jsonb),
    (new.id, 2, 'wfo', true, '07:00', '10:00', '11:30', '20:30', 45, 140,
      '[{"start":"07:20","end":"08:20","focus":"DSA"},{"start":"08:35","end":"09:35","focus":"Main Subject"},{"start":"09:35","end":"09:55","focus":"Revision / Interview Questions"}]'::jsonb),
    (new.id, 3, 'wfo', true, '07:00', '10:00', '11:30', '20:30', 45, 140,
      '[{"start":"07:20","end":"08:20","focus":"DSA"},{"start":"08:35","end":"09:35","focus":"Main Subject"},{"start":"09:35","end":"09:55","focus":"Revision / Interview Questions"}]'::jsonb),
    -- Thursday-Friday: WFH
    (new.id, 4, 'wfh', true, '07:00', '10:00', '11:30', '20:30', 0, 190,
      '[{"start":"07:20","end":"08:20","focus":"DSA"},{"start":"08:35","end":"10:00","focus":"Deep Learning"},{"start":"10:30","end":"11:15","focus":"Practical Coding"}]'::jsonb),
    (new.id, 5, 'wfh', true, '07:00', '10:00', '11:30', '20:30', 0, 190,
      '[{"start":"07:20","end":"08:20","focus":"DSA"},{"start":"08:35","end":"10:00","focus":"Deep Learning"},{"start":"10:30","end":"11:15","focus":"Practical Coding"}]'::jsonb),
    -- Saturday: Deep Study
    (new.id, 6, 'weekend_deep', true, '07:30', '10:00', null, null, 0, 270,
      '[{"start":"08:30","end":"10:00","focus":"DSA Practice"},{"start":"10:30","end":"12:00","focus":"Subject Deep Dive"},{"start":"14:00","end":"15:00","focus":"Project Implementation"},{"start":"16:00","end":"16:30","focus":"Mock Interview"}]'::jsonb)
  on conflict (user_id, day_of_week) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 12. SERVER-AUTHORITATIVE SECURITY DEFINER RPCs
-- -----------------------------------------------------------------------------

-- Study-mode lookup of a question's expected answer (explicitly requested by authenticated user)
create or replace function public.get_question_solution(p_question_id uuid)
returns table (
  question_id uuid,
  correct_option_ids uuid[],
  expected_answer text,
  detailed_explanation text,
  common_mistakes text[]
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  return query
  select k.question_id, k.correct_option_ids, k.expected_answer, k.detailed_explanation, k.common_mistakes
  from public.question_answer_keys k
  where k.question_id = p_question_id;
end;
$$;

-- Fetch solutions ONLY after an attempt is submitted (never exposes keys while in_progress)
create or replace function public.get_attempt_solutions(p_attempt_id uuid)
returns table (
  question_id uuid,
  correct_option_ids uuid[],
  expected_answer text,
  detailed_explanation text,
  common_mistakes text[]
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt public.test_attempts;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_attempt
  from public.test_attempts
  where id = p_attempt_id and user_id = auth.uid();

  if not found then
    raise exception 'Attempt not found';
  end if;

  if v_attempt.status = 'in_progress' then
    raise exception 'Solutions are locked until the test is submitted';
  end if;

  return query
  select k.question_id, k.correct_option_ids, k.expected_answer, k.detailed_explanation, k.common_mistakes
  from public.question_answer_keys k
  where k.question_id = any(v_attempt.question_order);
end;
$$;

-- Authoritative, duplicate-safe test submission & scoring
create or replace function public.submit_test_attempt(p_attempt_id uuid)
returns public.test_attempts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt public.test_attempts;
  v_test public.tests;
  v_qid uuid;
  v_response public.test_responses;
  v_key public.question_answer_keys;
  v_marks numeric(6,2);
  v_total_q integer := 0;
  v_correct integer := 0;
  v_incorrect integer := 0;
  v_unattempted integer := 0;
  v_score numeric(8,2) := 0;
  v_max_score numeric(8,2) := 0;
  v_accuracy numeric(5,2) := 0;
  v_topic_breakdown jsonb;
  v_diff_breakdown jsonb;
  v_is_correct boolean;
  v_awarded numeric(6,2);
  v_topic_row record;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_attempt
  from public.test_attempts
  where id = p_attempt_id and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Test attempt not found';
  end if;

  -- Idempotent guard against duplicate submissions
  if v_attempt.status <> 'in_progress' then
    return v_attempt;
  end if;

  select * into v_test from public.tests where id = v_attempt.test_id;

  foreach v_qid in array v_attempt.question_order loop
    v_total_q := v_total_q + 1;

    select coalesce(tq.marks, 1) into v_marks
    from public.test_questions tq
    where tq.test_id = v_attempt.test_id and tq.question_id = v_qid;

    if v_marks is null then
      v_marks := 1;
    end if;

    v_max_score := v_max_score + v_marks;

    select * into v_response
    from public.test_responses
    where attempt_id = v_attempt.id and question_id = v_qid;

    select * into v_key
    from public.question_answer_keys
    where question_id = v_qid;

    if v_response.id is null or (v_response.selected_option_id is null and coalesce(trim(v_response.text_response), '') = '') then
      v_unattempted := v_unattempted + 1;
      v_is_correct := null;
      v_awarded := 0;
    elsif v_response.selected_option_id is not null and v_key.correct_option_ids is not null and v_response.selected_option_id = any(v_key.correct_option_ids) then
      v_correct := v_correct + 1;
      v_is_correct := true;
      v_awarded := v_marks;
      v_score := v_score + v_awarded;
    elsif v_response.selected_option_id is not null then
      v_incorrect := v_incorrect + 1;
      v_is_correct := false;
      v_awarded := -coalesce(v_test.negative_marking, 0);
      v_score := v_score + v_awarded;
    else
      -- Non-MCQ free text answer requires self-review; count neutrally as attempted
      v_is_correct := null;
      v_awarded := 0;
      v_unattempted := v_unattempted + 1;
    end if;

    if v_response.id is not null then
      update public.test_responses
      set is_correct = v_is_correct, marks_awarded = v_awarded
      where id = v_response.id;
    else
      insert into public.test_responses (attempt_id, user_id, question_id, is_correct, marks_awarded)
      values (v_attempt.id, auth.uid(), v_qid, null, 0);
    end if;
  end loop;

  if (v_correct + v_incorrect) > 0 then
    v_accuracy := round((v_correct::numeric / (v_correct + v_incorrect)::numeric) * 100, 2);
  end if;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_topic_breakdown
  from (
    select
      coalesce(tp.id::text, 'general') as topic_id,
      coalesce(tp.title, tech.name) as topic_title,
      tech.name as technology_name,
      count(*) filter (where tr.is_correct = true) as correct,
      count(*) filter (where tr.is_correct = false) as incorrect,
      count(*) as total,
      round(
        case when count(*) filter (where tr.is_correct is not null) > 0
          then (count(*) filter (where tr.is_correct = true)::numeric / count(*) filter (where tr.is_correct is not null)::numeric) * 100
          else 0
        end, 1
      ) as accuracy
    from public.test_responses tr
    join public.questions q on q.id = tr.question_id
    join public.technologies tech on tech.id = q.technology_id
    left join public.topics tp on tp.id = q.topic_id
    where tr.attempt_id = v_attempt.id
    group by tp.id, tp.title, tech.name
  ) t;

  select coalesce(jsonb_agg(row_to_json(d)), '[]'::jsonb) into v_diff_breakdown
  from (
    select
      q.difficulty,
      count(*) filter (where tr.is_correct = true) as correct,
      count(*) filter (where tr.is_correct = false) as incorrect,
      count(*) as total
    from public.test_responses tr
    join public.questions q on q.id = tr.question_id
    where tr.attempt_id = v_attempt.id
    group by q.difficulty
  ) d;

  update public.test_attempts
  set
    status = 'submitted',
    submitted_at = timezone('utc', now()),
    time_taken_seconds = greatest(0, extract(epoch from (timezone('utc', now()) - v_attempt.started_at))::integer),
    total_questions = v_total_q,
    correct_count = v_correct,
    incorrect_count = v_incorrect,
    unattempted_count = v_unattempted,
    score = v_score,
    max_score = v_max_score,
    accuracy_percent = v_accuracy,
    topic_breakdown = v_topic_breakdown,
    difficulty_breakdown = v_diff_breakdown
  where id = v_attempt.id
  returning * into v_attempt;

  -- Automatically enqueue weak topics (< 60% accuracy) into revision_queue
  for v_topic_row in
    select
      tr.question_id,
      q.topic_id,
      coalesce(tp.title, q.title) as title,
      tech.name as technology_name
    from public.test_responses tr
    join public.questions q on q.id = tr.question_id
    join public.technologies tech on tech.id = q.technology_id
    left join public.topics tp on tp.id = q.topic_id
    where tr.attempt_id = v_attempt.id and tr.is_correct = false
  loop
    insert into public.revision_queue (
      user_id, entity_type, entity_id, title, technology_name, reason, priority, next_revision_date, status
    ) values (
      auth.uid(),
      case when v_topic_row.topic_id is not null then 'topic' else 'question' end,
      coalesce(v_topic_row.topic_id, v_topic_row.question_id),
      v_topic_row.title,
      v_topic_row.technology_name,
      'low_test_score',
      'high',
      current_date + 1,
      'pending'
    )
    on conflict (user_id, entity_type, entity_id) do update
      set reason = 'low_test_score',
          priority = 'high',
          status = 'pending',
          next_revision_date = least(public.revision_queue.next_revision_date, current_date + 1),
          updated_at = timezone('utc', now());
  end loop;

  return v_attempt;
end;
$$;

-- -----------------------------------------------------------------------------
-- 13. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
-- Enable RLS on ALL tables
alter table public.profiles enable row level security;
alter table public.work_schedules enable row level security;
alter table public.user_schedule_exceptions enable row level security;
alter table public.study_preferences enable row level security;
alter table public.user_goals enable row level security;
alter table public.roadmap_phases enable row level security;
alter table public.roadmap_weeks enable row level security;
alter table public.technologies enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.subtopics enable row level security;
alter table public.learning_resources enable row level security;
alter table public.user_topic_progress enable row level security;
alter table public.user_subtopic_progress enable row level security;
alter table public.study_tasks enable row level security;
alter table public.study_sessions enable row level security;
alter table public.calendar_events enable row level security;
alter table public.tags enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.question_answer_keys enable row level security; -- Intentionally NO client SELECT policy!
alter table public.question_tags enable row level security;
alter table public.question_references enable row level security;
alter table public.question_companies enable row level security;
alter table public.user_answers enable row level security;
alter table public.answer_history enable row level security;
alter table public.bookmarks enable row level security;
alter table public.coding_problems enable row level security;
alter table public.coding_attempts enable row level security;
alter table public.tests enable row level security;
alter table public.test_questions enable row level security;
alter table public.test_attempts enable row level security;
alter table public.test_responses enable row level security;
alter table public.revision_queue enable row level security;
alter table public.revision_history enable row level security;
alter table public.notes enable row level security;
alter table public.company_profiles enable row level security;
alter table public.company_interview_rounds enable row level security;
alter table public.company_preparation_topics enable row level security;
alter table public.mock_interviews enable row level security;
alter table public.mock_interview_questions enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;

-- Profiles (pk = auth.uid())
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Standard user-owned tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'work_schedules','user_schedule_exceptions','study_preferences','user_goals',
    'user_topic_progress','user_subtopic_progress','study_tasks','study_sessions','calendar_events',
    'user_answers','answer_history','bookmarks','coding_attempts',
    'test_attempts','test_responses','revision_queue','revision_history',
    'notes','company_profiles','company_interview_rounds','company_preparation_topics',
    'mock_interviews','mock_interview_questions','notifications','notification_preferences'
  ] loop
    execute format('create policy %I on public.%I for select to authenticated using (user_id = auth.uid())', tbl || '_select_own', tbl);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = auth.uid())', tbl || '_insert_own', tbl);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', tbl || '_update_own', tbl);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = auth.uid())', tbl || '_delete_own', tbl);
  end loop;
end;
$$;

-- Curated global read-only content (authenticated users can read; cannot mutate)
do $$
declare
  gtbl text;
begin
  foreach gtbl in array array[
    'roadmap_phases','roadmap_weeks','technologies','subjects','topics','subtopics',
    'learning_resources','tags','questions','question_options','question_tags',
    'question_references','question_companies','coding_problems'
  ] loop
    execute format('create policy %I on public.%I for select to authenticated using (true)', gtbl || '_read_all', gtbl);
  end loop;
end;
$$;

-- Tests: global curated tests (user_id is null) OR user's own custom tests
create policy "tests_select" on public.tests for select to authenticated using (user_id is null or user_id = auth.uid());
create policy "tests_insert_own" on public.tests for insert to authenticated with check (user_id = auth.uid());
create policy "tests_update_own" on public.tests for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tests_delete_own" on public.tests for delete to authenticated using (user_id = auth.uid());

-- Test questions: readable if parent test is visible; insertable/deletable only on user's own tests
create policy "test_questions_select" on public.test_questions for select to authenticated
  using (exists (select 1 from public.tests t where t.id = test_id and (t.user_id is null or t.user_id = auth.uid())));
create policy "test_questions_insert_own" on public.test_questions for insert to authenticated
  with check (exists (select 1 from public.tests t where t.id = test_id and t.user_id = auth.uid()));
create policy "test_questions_delete_own" on public.test_questions for delete to authenticated
  using (exists (select 1 from public.tests t where t.id = test_id and t.user_id = auth.uid()));
