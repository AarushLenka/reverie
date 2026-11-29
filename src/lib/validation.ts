import "server-only";

import { z } from "zod";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, questions } from "@/lib/questions";

const questionSchema = (question: (typeof questions)[number]) => {
  const text = z.string().trim().max(question.maxLength, `Use ${question.maxLength.toLocaleString()} characters or fewer.`);
  return question.required ? text.min(1, question.requiredMessage) : text.default("");
};

const nameQuestion = questions.find((question) => question.key === "name")!;
const answerShape = Object.fromEntries(
  questions
    .filter((question) => question.key !== "name")
    .map((question) => [question.key, questionSchema(question)]),
);

export const entrySchema = z.object({
  name: z.string().trim().min(1, nameQuestion.requiredMessage).max(nameQuestion.maxLength, `Use ${nameQuestion.maxLength} characters or fewer.`),
  answers: z.object(answerShape).strict(),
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
