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

const wholeNumber = /^\d+$/;
const NOT_A_NUMBER = "Enter a whole number.";
const outside = (min: number, max: number) => `Use a number from ${min} to ${max}.`;

export const requiredNumber = (min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(wholeNumber, NOT_A_NUMBER)
    .transform(Number)
    .refine((value) => value >= min && value <= max, outside(min, max));

/** An empty number field means "not set". */
export const optionalNumber = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((text) => text === "" || wholeNumber.test(text), { error: NOT_A_NUMBER, abort: true })
    .transform((text) => (text === "" ? null : Number(text)))
    .refine((value) => value === null || (value >= min && value <= max), outside(min, max));

/** Selects give text, but the backend expects a number. */
export const priorityChoice = z.enum(["1", "2", "3"]).transform((value) => Number(value) as 1 | 2 | 3);
