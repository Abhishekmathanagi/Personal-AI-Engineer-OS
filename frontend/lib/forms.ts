import { z } from "zod";

/** Rules shared by forms. The backend checks the same limits again. */
export const requiredText = (message: string, max: number) =>
  z.string().trim().min(1, message).max(max, `Use ${max} characters or fewer.`);

export const optionalText = (max = 5000) =>
  z.string().trim().max(max, `Use ${max} characters or fewer.`);

/** An empty date field means "no date". */
export const optionalDay = z
  .union([z.literal(""), z.iso.date("Choose a date.")])
  .transform((value) => value || null);

/** Only web addresses, because a "javascript:" link would run code when clicked. */
export const optionalLink = z.union([
  z.literal(""),
  z.url({ protocol: /^https?$/, error: "Use a full link that starts with https://" }).max(500),
]);

/** Selects give text, but the backend expects a number. */
export const priorityChoice = z.enum(["1", "2", "3"]).transform((value) => Number(value) as 1 | 2 | 3);
