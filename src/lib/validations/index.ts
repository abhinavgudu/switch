import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signupSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(80),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  current_designation: z.string().trim().min(1).max(100),
  current_company: z.string().trim().min(1).max(100),
  years_of_experience: z.coerce.number().min(0).max(50),
  target_role: z.string().trim().min(2).max(120),
  target_experience_level: z.string().trim().max(80),
  preferred_locations: z.array(z.string().trim()).default([]),
  expected_salary_min: z.coerce.number().int().min(0).nullable().optional(),
  expected_salary_max: z.coerce.number().int().min(0).nullable().optional(),
  salary_currency: z.string().trim().min(3).max(5).default("INR"),
  target_switching_date: z.string().nullable().optional(),
  strong_technologies: z.array(z.string().trim()).default([]),
  weak_technologies: z.array(z.string().trim()).default([]),
  preparation_priorities: z.array(z.string().trim()).default([]),
  career_objective: z.string().trim().max(600),
  is_prep_paused: z.boolean().default(false),
  paused_reason: z.string().trim().max(300).nullable().optional(),
});

export const workScheduleRowSchema = z.object({
  day_of_week: z.number().int().min(0).max(6),
  day_mode: z.enum(["wfo", "wfh", "weekend_deep", "weekend_light", "holiday", "leave"]),
  is_study_day: z.boolean(),
  wake_up_time: z.string().min(4),
  ready_time: z.string().min(4),
  office_start_time: z.string().nullable().optional(),
  office_end_time: z.string().nullable().optional(),
  commute_minutes: z.coerce.number().int().min(0).max(240),
  target_study_minutes: z.coerce.number().int().min(0).max(720),
});

export const studyTaskSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  expected_outcome: z.string().trim().max(500).nullable().optional(),
  task_type: z.enum(["study", "dsa", "revision", "project", "test", "mock", "notes"]),
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  start_time: z.string().nullable().optional(),
  end_time: z.string().nullable().optional(),
  estimated_minutes: z.coerce.number().int().min(5).max(480),
  priority: z.enum(["low", "medium", "high", "critical"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  topic_id: z.string().uuid().nullable().optional(),
  technology_id: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const userAnswerSchema = z.object({
  question_id: z.string().uuid(),
  answer_text: z.string().max(15000).default(""),
  personal_explanation: z.string().max(10000).default(""),
  code_snippet: z.string().max(15000).default(""),
  personal_notes: z.string().max(10000).default(""),
  confidence_rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  needs_revision: z.boolean().default(false),
  is_draft: z.boolean().default(false),
  last_result: z.enum(["correct", "incorrect", "self_reviewed"]).nullable().optional(),
});

export const codingAttemptSchema = z.object({
  problem_id: z.string().uuid(),
  status: z.enum(["unsolved", "attempted", "solved", "needs_revision"]),
  brute_force_approach: z.string().max(8000).optional(),
  optimized_approach: z.string().max(8000).optional(),
  solution_code: z.string().max(20000).optional(),
  solution_language: z.string().max(30).default("java"),
  solution_url: z.string().trim().url("Must be a valid URL").or(z.literal("")).optional(),
  time_complexity: z.string().max(60).optional(),
  space_complexity: z.string().max(60).optional(),
  mistakes: z.string().max(4000).optional(),
  personal_notes: z.string().max(6000).optional(),
  time_taken_minutes: z.coerce.number().int().min(0).max(600).nullable().optional(),
  confidence_rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  next_revision_date: z.string().nullable().optional(),
});

export const noteSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(180),
  content_markdown: z.string().max(50000).default(""),
  technology_id: z.string().uuid().nullable().optional(),
  topic_id: z.string().uuid().nullable().optional(),
  question_id: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim()).default([]),
  is_pinned: z.boolean().default(false),
  is_bookmarked: z.boolean().default(false),
});

export const companyProfileSchema = z.object({
  company_name: z.string().trim().min(1, "Company name is required").max(120),
  target_role: z.string().trim().min(1, "Target role is required").max(140),
  experience_level: z.string().trim().max(80).optional(),
  location: z.string().trim().max(120).optional(),
  job_description: z.string().trim().max(15000).optional(),
  required_skills: z.array(z.string().trim()).default([]),
  dsa_expectations: z.string().trim().max(2000).optional(),
  system_design_expectations: z.string().trim().max(2000).optional(),
  behavioural_notes: z.string().trim().max(3000).optional(),
  interview_notes: z.string().trim().max(5000).optional(),
  application_url: z.string().trim().url("Must be a valid URL").or(z.literal("")).optional(),
  applied_date: z.string().nullable().optional(),
  status: z
    .enum(["researching", "preparing", "applied", "interviewing", "offer", "rejected", "archived"])
    .default("preparing"),
});

export const mockInterviewSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  interview_type: z.enum([
    "java",
    "backend",
    "frontend",
    "full_stack",
    "dsa",
    "system_design",
    "behavioural",
  ]),
  company_id: z.string().uuid().nullable().optional(),
  interview_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duration_minutes: z.coerce.number().int().min(10).max(240),
  overall_score: z.coerce.number().min(0).max(10).nullable().optional(),
  confidence_rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  strengths: z.string().trim().max(3000).optional(),
  weaknesses: z.string().trim().max(3000).optional(),
  feedback: z.string().trim().max(5000).optional(),
  improvement_plan: z.string().trim().max(5000).optional(),
  status: z.enum(["planned", "completed", "cancelled"]).default("planned"),
});

export const customTestSchema = z.object({
  title: z.string().trim().min(3, "Test title is required").max(140),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().min(2).max(80),
  technology_id: z.string().uuid().nullable().optional(),
  difficulty: z.enum(["easy", "medium", "hard", "mixed"]).default("mixed"),
  duration_minutes: z.coerce.number().int().min(5).max(180).default(15),
  negative_marking: z.coerce.number().min(0).max(2).default(0),
  randomize_questions: z.boolean().default(true),
  question_count: z.coerce.number().int().min(1).max(50).default(5),
});

export const questionOptionInputSchema = z.object({
  label: z.string().trim().min(1).max(5),
  text: z.string().trim().min(1).max(1000),
  is_correct: z.boolean().default(false),
});

export const createQuestionSchema = z.object({
  technology_id: z.string().uuid("Select a technology"),
  topic_id: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(3, "Title is required").max(300),
  description: z.string().trim().min(3, "Description is required").max(6000),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  question_type: z
    .enum(["mcq", "conceptual", "coding", "scenario", "debugging", "system_design", "behavioural"])
    .default("conceptual"),
  interview_category: z
    .enum(["core", "technical", "architecture", "problem_solving", "production", "behavioural", "hr"])
    .default("technical"),
  code_example: z.string().max(15000).nullable().optional(),
  code_language: z.string().max(40).nullable().optional(),
  expected_answer: z.string().max(15000).default(""),
  detailed_explanation: z.string().max(15000).default(""),
  common_mistakes: z.array(z.string().trim()).default([]),
  follow_up_questions: z.array(z.string().trim()).default([]),
  options: z.array(questionOptionInputSchema).default([]),
});

export const aiExtractedQuestionSchema = z.object({
  title: z.string().trim().min(3).max(300),
  description: z.string().trim().min(3).max(6000),
  technology_hint: z.string().trim().max(80).optional().default(""),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  question_type: z
    .enum(["mcq", "conceptual", "coding", "scenario", "debugging", "system_design", "behavioural"])
    .default("conceptual"),
  interview_category: z
    .enum(["core", "technical", "architecture", "problem_solving", "production", "behavioural", "hr"])
    .default("technical"),
  code_example: z.string().max(15000).nullable().optional().default(null),
  code_language: z.string().max(40).nullable().optional().default(null),
  expected_answer: z.string().max(15000).default(""),
  detailed_explanation: z.string().max(15000).default(""),
  common_mistakes: z.array(z.string().trim()).default([]),
  follow_up_questions: z.array(z.string().trim()).default([]),
  options: z.array(questionOptionInputSchema).default([]),
});
