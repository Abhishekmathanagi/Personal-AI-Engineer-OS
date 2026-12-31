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
