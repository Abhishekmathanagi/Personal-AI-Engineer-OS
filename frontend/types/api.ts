import { z } from "zod";

/** What the backend sends. Checked when it arrives, so a mismatch is caught early. */
export const userSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  display_name: z.string(),
  timezone: z.string().nullable(),
});
export type User = z.infer<typeof userSchema>;
export type UserUpdate = Partial<{ display_name: string; timezone: string }>;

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
  kind: z.enum(["study", "goal", "review"]),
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
