import { z } from "zod";

export const notificationKindSchema = z.enum(["goal", "project", "application", "streak"]);
export type NotificationKind = z.infer<typeof notificationKindSchema>;

/** What the backend sends. Checked when it arrives, so a mismatch is caught early. */
export const userSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  display_name: z.string(),
  timezone: z.string().nullable(),
  daily_study_minutes: z.number().nullable(),
  muted_notifications: z.array(notificationKindSchema),
});
export type User = z.infer<typeof userSchema>;
export type UserUpdate = Partial<Omit<User, "id" | "email" | "timezone"> & { timezone: string }>;

export const topicSchema = z.object({ id: z.uuid(), name: z.string() });
export type Topic = z.infer<typeof topicSchema>;

export const subjectSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  topics: z.array(topicSchema),
});
export type Subject = z.infer<typeof subjectSchema>;

const day = z.iso.date();
const time = z.iso.datetime({ offset: true });

export const goalCategorySchema = z.enum([
  "learning",
  "coding",
  "project",
  "dsa",
  "applications",
  "personal",
]);
export type GoalCategory = z.infer<typeof goalCategorySchema>;

export const goalSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  category: goalCategorySchema,
  priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  estimated_minutes: z.number().nullable(),
  due_date: day,
  completed_at: time.nullable(),
});
export type Goal = z.infer<typeof goalSchema>;
export type GoalView = "today" | "upcoming" | "overdue" | "completed";
export type GoalInput = Omit<Goal, "id" | "completed_at">;

export const reviewSchema = z.object({
  review_date: day,
  accomplished: z.string(),
  missed: z.string(),
  blocker: z.string(),
  learned: z.string(),
  improve: z.string(),
});
export type Review = z.infer<typeof reviewSchema>;

export const sessionTypeSchema = z.enum([
  "learning",
  "coding",
  "revision",
  "project_work",
  "problem_solving",
]);
export type SessionType = z.infer<typeof sessionTypeSchema>;

export const sessionSchema = z.object({
  id: z.uuid(),
  subject: z.object({ id: z.uuid(), name: z.string() }),
  topic: topicSchema.nullable(),
  session_type: sessionTypeSchema,
  started_at: time,
  ended_at: time.nullable(),
  duration_seconds: z.number().nullable(),
  learned: z.string(),
  output: z.string(),
  understanding: z.number().nullable(),
});
export type Session = z.infer<typeof sessionSchema>;

export const timerSchema = sessionSchema.extend({
  paused: z.boolean(),
  elapsed_seconds: z.number(),
});
export type Timer = z.infer<typeof timerSchema>;

export const sessionPageSchema = z.object({
  items: z.array(sessionSchema),
  total: z.number(),
  total_seconds: z.number(),
});

const daySecondsSchema = z.object({ date: day, subject_id: z.uuid(), seconds: z.number() });
export type DaySeconds = z.infer<typeof daySecondsSchema>;

export const studySummarySchema = z.object({
  start: day,
  end: day,
  total_seconds: z.number(),
  active_days: z.number(),
  days: z.array(daySecondsSchema),
  top_topics: z.array(z.object({ topic: z.string(), subject: z.string(), seconds: z.number() })),
});

const activityDaySchema = z.object({
  date: day,
  study_seconds: z.number(),
  goals_completed: z.number(),
});
export type ActivityDay = z.infer<typeof activityDaySchema>;

const activityItemSchema = z.object({
  kind: z.enum(["study", "goal", "review", "skill", "project", "application"]),
  title: z.string(),
  seconds: z.number().nullable(),
  at: time,
});
export type ActivityItem = z.infer<typeof activityItemSchema>;

export const dashboardSchema = z.object({
  today: day,
  study_seconds_today: z.number(),
  study_seconds_yesterday: z.number(),
  study_seconds_week: z.number(),
  study_seconds_previous_week: z.number(),
  goals_done_today: z.number(),
  goals_total_today: z.number(),
  current_streak: z.number(),
  longest_streak: z.number(),
  week: z.array(daySecondsSchema),
  activity: z.array(activityDaySchema),
  recent: z.array(activityItemSchema),
  upcoming: z.array(goalSchema),
});
export type Dashboard = z.infer<typeof dashboardSchema>;

// --- Skills ---

export const skillCategorySchema = z.enum([
  "programming",
  "ai_engineering",
  "machine_learning",
  "generative_ai",
  "backend",
  "frontend",
  "databases",
  "devops",
  "cloud",
  "dsa",
]);
export type SkillCategory = z.infer<typeof skillCategorySchema>;

export const evidenceKindSchema = z.enum([
  "exercise",
  "feature",
  "debugging",
  "project",
  "real_world",
]);
export type EvidenceKind = z.infer<typeof evidenceKindSchema>;

const evidenceSchema = z.object({
  id: z.uuid(),
  kind: evidenceKindSchema,
  title: z.string(),
  url: z.string(),
  note: z.string(),
  happened_on: day,
  project: z.object({ id: z.uuid(), name: z.string() }).nullable(),
});
export type Evidence = z.infer<typeof evidenceSchema>;

export const skillSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  category: skillCategorySchema,
  level: z.number(),
  target_level: z.number(),
  supported_level: z.number(),
  description: z.string(),
  resources: z.string(),
  notes: z.string(),
  next_step: z.string(),
  last_practiced_on: day.nullable(),
  evidence: z.array(evidenceSchema),
  level_changes: z.array(
    z.object({ from_level: z.number(), to_level: z.number(), changed_at: time }),
  ),
});
export type Skill = z.infer<typeof skillSchema>;

// --- Projects ---

export const projectCategorySchema = z.enum([
  "llm_app",
  "rag",
  "agents",
  "machine_learning",
  "deep_learning",
  "nlp",
  "computer_vision",
  "backend",
  "full_stack",
  "data",
  "other",
]);
export type ProjectCategory = z.infer<typeof projectCategorySchema>;

export const projectStatusSchema = z.enum([
  "planning",
  "in_progress",
  "on_hold",
  "review",
  "completed",
  "archived",
]);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

export const taskStatusSchema = z.enum(["todo", "in_progress", "review", "done"]);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

const priority = z.union([z.literal(1), z.literal(2), z.literal(3)]);

const taskSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  status: taskStatusSchema,
  priority,
  due_date: day.nullable(),
  completed_at: time.nullable(),
});
export type Task = z.infer<typeof taskSchema>;

const milestoneSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  due_date: day.nullable(),
  completed_at: time.nullable(),
});
export type Milestone = z.infer<typeof milestoneSchema>;

export const projectSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string(),
  category: projectCategorySchema,
  status: projectStatusSchema,
  priority,
  tech_stack: z.array(z.string()),
  github_url: z.string(),
  live_url: z.string(),
  docs_url: z.string(),
  start_date: day.nullable(),
  deadline: day.nullable(),
  completed_on: day.nullable(),
  tasks_done: z.number(),
  tasks_total: z.number(),
  created_at: time,
  updated_at: time,
});
export type Project = z.infer<typeof projectSchema>;

export const projectDetailSchema = projectSchema.extend({
  objectives: z.string(),
  notes: z.string(),
  tasks: z.array(taskSchema),
  milestones: z.array(milestoneSchema),
});
export type ProjectDetail = z.infer<typeof projectDetailSchema>;

export const projectStatsSchema = z.object({
  total: z.number(),
  active: z.number(),
  completed: z.number(),
  delayed: z.number(),
  average_days: z.number().nullable(),
});

// --- Job applications ---

export const applicationStatusSchema = z.enum([
  "saved",
  "applied",
  "assessment",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
]);
export type ApplicationStatus = z.infer<typeof applicationStatusSchema>;

export const workModeSchema = z.enum(["remote", "hybrid", "onsite"]);
export type WorkMode = z.infer<typeof workModeSchema>;

export const interviewKindSchema = z.enum([
  "phone",
  "technical",
  "system_design",
  "behavioral",
  "hr",
  "other",
]);
export type InterviewKind = z.infer<typeof interviewKindSchema>;

export const interviewOutcomeSchema = z.enum(["pending", "passed", "failed", "cancelled"]);
export type InterviewOutcome = z.infer<typeof interviewOutcomeSchema>;

const interviewSchema = z.object({
  id: z.uuid(),
  round_name: z.string(),
  kind: interviewKindSchema,
  scheduled_at: time,
  topics: z.string(),
  questions: z.string(),
  feedback: z.string(),
  outcome: interviewOutcomeSchema,
});
export type Interview = z.infer<typeof interviewSchema>;

export const applicationSchema = z.object({
  id: z.uuid(),
  company: z.string(),
  role: z.string(),
  status: applicationStatusSchema,
  location: z.string(),
  work_mode: workModeSchema.nullable(),
  salary_range: z.string(),
  applied_on: day.nullable(),
  follow_up_on: day.nullable(),
  resume_version: z.string(),
});
export type Application = z.infer<typeof applicationSchema>;

export const applicationDetailSchema = applicationSchema.extend({
  job_description: z.string(),
  url: z.string(),
  recruiter: z.string(),
  contact: z.string(),
  notes: z.string(),
  events: z.array(z.object({ status: applicationStatusSchema, occurred_at: time })),
  interviews: z.array(interviewSchema),
});
export type ApplicationDetail = z.infer<typeof applicationDetailSchema>;

export const applicationPageSchema = z.object({
  items: z.array(applicationSchema),
  total: z.number(),
});

const rate = z.number().nullable();
export const applicationStatsSchema = z.object({
  total: z.number(),
  sent: z.number(),
  sent_this_month: z.number(),
  assessment_rate: rate,
  interview_rate: rate,
  offer_rate: rate,
  rejection_rate: rate,
  sent_needed_for_rates: z.number(),
  resumes: z.array(z.object({ version: z.string(), sent: z.number(), interviews: z.number() })),
});

export const agendaItemSchema = z.object({
  kind: z.enum(["interview", "follow_up"]),
  application_id: z.uuid(),
  company: z.string(),
  role: z.string(),
  round_name: z.string(),
  day,
  at: time.nullable(),
});
export type AgendaItem = z.infer<typeof agendaItemSchema>;

// --- Coding problems ---

export const difficultySchema = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof difficultySchema>;

export const problemSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  url: z.string(),
  topic: z.string(),
  difficulty: difficultySchema,
  attempts: z.number(),
  solved: z.boolean(),
  minutes: z.number().nullable(),
  practiced_on: day,
  notes: z.string(),
});
export type Problem = z.infer<typeof problemSchema>;

export const problemPageSchema = z.object({
  items: z.array(problemSchema),
  total: z.number(),
  solved: z.number(),
  topics: z.array(z.string()),
});

// --- Analytics and reports ---

const comparedSchema = z.object({ current: z.number(), previous: z.number() });
export type Compared = z.infer<typeof comparedSchema>;
const dayCountSchema = z.object({ date: day, count: z.number() });
export type DayCount = z.infer<typeof dayCountSchema>;

export const analyticsSchema = z.object({
  start: day,
  end: day,
  days: z.number(),
  learning: z.object({
    seconds: comparedSchema,
    active_days: z.number(),
    days: z.array(daySecondsSchema),
    top_topics: studySummarySchema.shape.top_topics,
    goals_due: z.number(),
    goals_due_done: z.number(),
  }),
  dsa: z.object({
    solved: comparedSchema,
    tried: z.number(),
    attempts: z.number(),
    accuracy: z.number().nullable(),
    tried_needed_for_accuracy: z.number(),
    difficulties: z.array(
      z.object({ difficulty: difficultySchema, tried: z.number(), solved: z.number() }),
    ),
    topics: z.array(z.object({ topic: z.string(), tried: z.number(), solved: z.number() })),
  }),
  projects: z.object({
    tasks_done: comparedSchema,
    milestones_reached: z.number(),
    completed: z.array(z.object({ id: z.uuid(), name: z.string(), completed_on: day })),
    tasks_by_day: z.array(dayCountSchema),
  }),
  jobs: z.object({
    sent: comparedSchema,
    assessments: z.number(),
    interviews: z.number(),
    offers: z.number(),
    rejections: z.number(),
    sent_by_day: z.array(dayCountSchema),
  }),
});
export type Analytics = z.infer<typeof analyticsSchema>;

const priorityItemSchema = z.object({
  kind: z.enum(["goal", "project", "application", "skill", "study"]),
  id: z.uuid().nullable(),
  title: z.string(),
  reason: z.string(),
});
export type PriorityItem = z.infer<typeof priorityItemSchema>;

export const weeklyReportSchema = z.object({
  start: day,
  end: day,
  in_progress: z.boolean(),
  study: studySummarySchema,
  previous_seconds: z.number(),
  goals_done: z.array(z.string()),
  goals_due: z.number(),
  goals_due_done: z.number(),
  problems_tried: z.number(),
  problems_solved: z.number(),
  skills: z.array(
    z.object({ id: z.uuid(), name: z.string(), from_level: z.number(), to_level: z.number() }),
  ),
  evidence: z.array(z.string()),
  projects: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      completed: z.boolean(),
      tasks: z.array(z.string()),
      milestones: z.array(z.string()),
    }),
  ),
  applications: z.array(z.object({ id: z.uuid(), company: z.string(), role: z.string() })),
  moves: z.array(z.object({ company: z.string(), status: applicationStatusSchema })),
  interviews: z.array(
    z.object({
      company: z.string(),
      round_name: z.string(),
      scheduled_at: time,
      outcome: interviewOutcomeSchema,
    }),
  ),
  blockers: z.array(z.object({ date: day, text: z.string() })),
  priorities: z.array(priorityItemSchema),
});
export type WeeklyReport = z.infer<typeof weeklyReportSchema>;

// --- Notifications and search ---

export const notificationSchema = z.object({
  key: z.string(),
  kind: notificationKindSchema,
  id: z.uuid().nullable(),
  title: z.string(),
  detail: z.string(),
  day,
  at: time.nullable(),
  late: z.boolean(),
  read: z.boolean(),
});
export type Notification = z.infer<typeof notificationSchema>;

export const searchResultSchema = z.object({
  kind: z.enum(["goal", "task", "skill", "project", "application", "session", "problem"]),
  id: z.uuid(),
  project_id: z.uuid().nullable(),
  title: z.string(),
  detail: z.string(),
  day: day.nullable(),
});
export type SearchResult = z.infer<typeof searchResultSchema>;

export const sourceSchema = z.enum([
  "today",
  "week",
  "progress",
  "skills",
  "projects",
  "applications",
]);
export type Source = z.infer<typeof sourceSchema>;

const goalSuggestionSchema = z.object({
  title: z.string(),
  description: z.string(),
  category: goalCategorySchema,
  priority: z.number(),
  estimated_minutes: z.number().nullable(),
  due_date: z.string(),
});
const projectSuggestionSchema = z.object({
  name: z.string(),
  description: z.string(),
  category: projectCategorySchema,
  tech_stack: z.array(z.string()),
});
const suggestionBase = z.object({
  id: z.string(),
  status: z.enum(["pending", "accepted", "dismissed"]),
  created_item_id: z.string().nullable(),
});
export const suggestionSchema = z.discriminatedUnion("kind", [
  suggestionBase.extend({ kind: z.literal("goal"), data: goalSuggestionSchema }),
  suggestionBase.extend({ kind: z.literal("project"), data: projectSuggestionSchema }),
]);
export type Suggestion = z.infer<typeof suggestionSchema>;

export const chatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  sources: z.array(sourceSchema),
  created_at: z.string(),
  suggestions: z.array(suggestionSchema),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const conversationSchema = z.object({
  id: z.string(),
  title: z.string(),
  updated_at: z.string(),
});
export type Conversation = z.infer<typeof conversationSchema>;
export const conversationDetailSchema = conversationSchema.extend({
  messages: z.array(chatMessageSchema),
});

export const assistantStatusSchema = z.object({
  configured: z.boolean(),
  questions_left: z.number(),
  questions_per_hour: z.number(),
});

/** The answer arrives piece by piece, one of these per line. */
export const chatEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("reading"), source: sourceSchema }),
  z.object({ type: z.literal("text"), text: z.string() }),
  z.object({ type: z.literal("done"), conversation_id: z.string() }),
  z.object({ type: z.literal("error"), detail: z.string() }),
]);
export type ChatEvent = z.infer<typeof chatEventSchema>;
