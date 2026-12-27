export type DayMode =
  | "wfo"
  | "wfh"
  | "weekend_deep"
  | "weekend_light"
  | "holiday"
  | "leave";

export type Difficulty = "easy" | "medium" | "hard";
export type Priority = "low" | "medium" | "high" | "critical";
export type TopicStatus =
  | "not_started"
  | "in_progress"
  | "learned"
  | "needs_revision"
  | "mastered";

export type TaskType = "study" | "dsa" | "revision" | "project" | "test" | "mock" | "notes";
export type TaskStatus = "not_started" | "in_progress" | "completed" | "skipped" | "rescheduled";

export type QuestionType =
  | "mcq"
  | "conceptual"
  | "coding"
  | "scenario"
  | "debugging"
  | "system_design"
  | "behavioural";

export type CodingStatus = "unsolved" | "attempted" | "solved" | "needs_revision";

export type SourceVerificationType =
  | "verified_experience"
  | "publicly_reported"
  | "community_reported"
  | "role_based_practice"
  | "ai_generated";

export interface TimeSlot {
  start: string;
  end: string;
  focus?: string;
  label?: string;
}

export interface ReadinessWeights {
  syllabus: number;
  dsa: number;
  questions: number;
  system_design: number;
  mocks: number;
  revision: number;
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  avatar_url: string | null;
  current_designation: string;
  current_company: string;
  years_of_experience: number;
  target_role: string;
  target_experience_level: string;
  preferred_locations: string[];
  expected_salary_min: number | null;
  expected_salary_max: number | null;
  salary_currency: string;
  target_switching_date: string | null;
  prep_start_date: string;
  strong_technologies: string[];
  weak_technologies: string[];
  preparation_priorities: string[];
  career_objective: string;
  is_prep_paused: boolean;
  paused_reason: string | null;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkSchedule {
  id: string;
  user_id: string;
  day_of_week: number;
  day_mode: DayMode;
  is_study_day: boolean;
  wake_up_time: string;
  ready_time: string;
  office_start_time: string | null;
  office_end_time: string | null;
  commute_minutes: number;
  target_study_minutes: number;
  preferred_slots: TimeSlot[];
  unavailable_slots: TimeSlot[];
}

export interface StudyPreferences {
  user_id: string;
  default_session_minutes: number;
  pomodoro_focus_minutes: number;
  pomodoro_break_minutes: number;
  revision_intervals_days: number[];
  daily_max_tasks: number;
  light_sunday: boolean;
  theme: "dark" | "light" | "system";
  timezone: string;
  readiness_weights: ReadinessWeights;
}

export interface RoadmapPhase {
  id: string;
  slug: string;
  phase_number: number;
  title: string;
  subtitle: string | null;
  description: string;
  start_week: number;
  end_week: number;
  estimated_hours: number;
  practical_project: string | null;
}

export interface RoadmapWeek {
  id: string;
  phase_id: string;
  week_number: number;
  title: string;
  focus_summary: string | null;
  estimated_hours: number;
  application_milestone: string | null;
}

export interface Technology {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string | null;
  icon_name: string | null;
  sort_order: number;
}

export interface Subject {
  id: string;
  phase_id: string;
  week_id: string | null;
  technology_id: string;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface Topic {
  id: string;
  subject_id: string;
  week_id: string | null;
  slug: string;
  title: string;
  overview: string;
  learning_objectives: string[];
  detailed_explanation: string | null;
  code_example: string | null;
  code_language: string | null;
  practical_exercises: string[];
  common_mistakes: string[];
  prerequisites: string[];
  estimated_minutes: number;
  difficulty: Difficulty;
  priority: Priority;
  sort_order: number;
  content_status: "complete" | "core" | "outline";
}

export interface Subtopic {
  id: string;
  topic_id: string;
  title: string;
  description: string | null;
  estimated_minutes: number;
  sort_order: number;
}

export interface LearningResource {
  id: string;
  topic_id: string | null;
  technology_id: string | null;
  title: string;
  url: string;
  resource_type: string;
  is_official: boolean;
}

export interface UserTopicProgress {
  id: string;
  user_id: string;
  topic_id: string;
  status: TopicStatus;
  confidence_rating: number | null;
  mastery_score: number;
  revision_notes: string | null;
  last_studied_at: string | null;
  completed_at: string | null;
}

export interface StudyTask {
  id: string;
  user_id: string;
  topic_id: string | null;
  subtopic_id: string | null;
  technology_id: string | null;
  title: string;
  description: string | null;
  expected_outcome: string | null;
  task_type: TaskType;
  scheduled_date: string;
  start_time: string | null;
  end_time: string | null;
  estimated_minutes: number;
  actual_minutes: number;
  priority: Priority;
  difficulty: Difficulty;
  status: TaskStatus;
  notes: string | null;
  reflection: string | null;
  rescheduled_from: string | null;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  slug: string;
  technology_id: string;
  subject_id: string | null;
  topic_id: string | null;
  title: string;
  description: string;
  difficulty: Difficulty;
  question_type: QuestionType;
  interview_category: string;
  code_example: string | null;
  code_language: string | null;
  follow_up_questions: string[];
  created_at: string;
}

export interface QuestionOption {
  id: string;
  question_id: string;
  option_label: string;
  option_text: string;
  sort_order: number;
}

export interface QuestionSolution {
  question_id: string;
  correct_option_ids: string[];
  expected_answer: string;
  detailed_explanation: string;
  common_mistakes: string[];
}

export interface UserAnswer {
  id: string;
  user_id: string;
  question_id: string;
  answer_text: string;
  personal_explanation: string;
  code_snippet: string;
  personal_notes: string;
  confidence_rating: number | null;
  needs_revision: boolean;
  is_draft: boolean;
  last_result: "correct" | "incorrect" | "self_reviewed" | null;
  attempted_at: string;
  updated_at: string;
}

export interface CodingProblem {
  id: string;
  slug: string;
  title: string;
  topic_category: string;
  pattern: string;
  difficulty: Difficulty;
  summary: string;
  constraints_text: string | null;
  example_io: string | null;
  hint: string | null;
  platform: string;
  external_url: string | null;
  target_time_complexity: string | null;
  target_space_complexity: string | null;
  week_number: number | null;
  sort_order: number;
}

export interface CodingAttempt {
  id: string;
  user_id: string;
  problem_id: string;
  status: CodingStatus;
  brute_force_approach: string | null;
  optimized_approach: string | null;
  solution_code: string | null;
  solution_language: string;
  solution_url: string | null;
  time_complexity: string | null;
  space_complexity: string | null;
  mistakes: string | null;
  personal_notes: string | null;
  time_taken_minutes: number | null;
  confidence_rating: number | null;
  next_revision_date: string | null;
  attempted_at: string;
}

export interface TestRecord {
  id: string;
  user_id: string | null;
  title: string;
  description: string | null;
  category: string;
  technology_id: string | null;
  difficulty: string;
  duration_minutes: number;
  negative_marking: number;
  randomize_questions: boolean;
  is_published: boolean;
  created_at: string;
}

export interface TopicBreakdownItem {
  topic_id: string;
  topic_title: string;
  technology_name: string;
  correct: number;
  incorrect: number;
  total: number;
  accuracy: number;
}

export interface TestAttempt {
  id: string;
  user_id: string;
  test_id: string;
  status: "in_progress" | "submitted" | "expired";
  question_order: string[];
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  time_taken_seconds: number;
  total_questions: number;
  correct_count: number;
  incorrect_count: number;
  unattempted_count: number;
  score: number;
  max_score: number;
  accuracy_percent: number;
  topic_breakdown: TopicBreakdownItem[];
  difficulty_breakdown: Array<{
    difficulty: string;
    correct: number;
    incorrect: number;
    total: number;
  }>;
}

export interface RevisionItem {
  id: string;
  user_id: string;
  entity_type: "topic" | "subtopic" | "question" | "dsa_problem" | "note";
  entity_id: string;
  title: string;
  technology_name: string | null;
  reason: string;
  priority: Priority;
  interval_step: number;
  revision_count: number;
  last_studied_at: string | null;
  next_revision_date: string;
  last_confidence: number | null;
  status: "pending" | "completed" | "snoozed";
}

export interface Note {
  id: string;
  user_id: string;
  technology_id: string | null;
  topic_id: string | null;
  question_id: string | null;
  title: string;
  content_markdown: string;
  tags: string[];
  is_pinned: boolean;
  is_bookmarked: boolean;
  created_at: string;
  updated_at: string;
}

export interface CompanyProfile {
  id: string;
  user_id: string;
  company_name: string;
  target_role: string;
  experience_level: string | null;
  location: string | null;
  job_description: string | null;
  required_skills: string[];
  dsa_expectations: string | null;
  system_design_expectations: string | null;
  behavioural_notes: string | null;
  interview_notes: string | null;
  application_url: string | null;
  applied_date: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface MockInterview {
  id: string;
  user_id: string;
  company_id: string | null;
  title: string;
  interview_type: string;
  interview_date: string;
  duration_minutes: number;
  overall_score: number | null;
  confidence_rating: number | null;
  strengths: string | null;
  weaknesses: string | null;
  feedback: string | null;
  improvement_plan: string | null;
  status: "planned" | "completed" | "cancelled";
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: string;
  action_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AiTutorConversation {
  id: string;
  user_id: string;
  title: string;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export interface AiTutorMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}
