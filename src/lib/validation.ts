import "server-only";

import { z } from "zod";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/questions";

const storyAnswer = z.string().trim().max(2000, "Keep this answer to 2,000 characters.");

export const entrySchema = z.object({
  name: z.string().trim().min(1, "Tell me your name.").max(100, "Use 100 characters or fewer."),
  answers: z.object({
    how_we_met: storyAnswer.min(1, "A little answer here, please."),
    favourite_memory: storyAnswer.min(1, "A little answer here, please."),
    unsaid_note: storyAnswer.default(""),
  }).strict(),
}).strict();

const attemptSchema = z.object({
  requestId: z.uuid(),
  attemptToken: z.string().regex(/^[a-f0-9]{64}$/),
});

export const uploadPreparationSchema = attemptSchema.extend({
  photo: z.object({
    id: z.uuid(),
    size: z.number().int().min(1).max(MAX_IMAGE_BYTES),
    mime: z.enum(IMAGE_TYPES),
  }).strict(),
}).strict();

export const submissionSchema = attemptSchema.extend({
  entry: entrySchema,
  photoId: z.uuid().nullable(),
}).strict();

export const loginSchema = z.object({
  email: z.email().max(320),
  password: z.string().min(1).max(1024),
}).strict();

export const adminSettingsSchema = z.object({
  submissions_open: z.boolean(),
}).strict();

export function fieldErrors(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(error.issues.map((issue) => [issue.path.join("."), issue.message]));
}
