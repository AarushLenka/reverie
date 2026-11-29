import { NextRequest } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { database } from "@/lib/database";
import { isAppConfigured } from "@/lib/env";
import { clientIpDigest, digestMatches, originIsAllowed, privateJson, readBoundedJson, tokenDigest } from "@/lib/http";
import { MAX_SUBMISSION_BYTES, QUESTIONNAIRE_VERSION } from "@/lib/questions";
import { submissionSchema } from "@/lib/validation";

export const runtime = "nodejs";

class BookPausedError extends Error {}

export async function POST(request: NextRequest) {
  if (!originIsAllowed(request)) return privateJson({ error: "This request could not be accepted." }, 403);
  if (!isAppConfigured()) return privateJson({ error: "Reverie is not ready to receive pages yet." }, 503);

  const parsedBody = await readBoundedJson(request, MAX_SUBMISSION_BYTES);
  const parsed = submissionSchema.safeParse(parsedBody.value);
  if (!parsedBody.ok || !parsed.success) return privateJson({ error: "Check the required answers and try again." }, 400);
  const input = parsed.data;
  const hash = tokenDigest(input.attemptToken);
  const ipHash = clientIpDigest(request);
  if (!ipHash) return privateJson({ error: "Reverie is not ready to receive pages yet." }, 503);

  try {
    const db = database();
    const settings = await db.settings.findUnique({ where: { id: 1 }, select: { ownerId: true, submissionsOpen: true } });
    if (!settings?.ownerId || settings.ownerId !== process.env.OWNER_USER_ID) return privateJson({ error: "Reverie is not ready to receive pages yet." }, 503);

    const existingEntry = await db.entry.findUnique({ where: { requestId: input.requestId }, select: { attemptTokenHash: true } });
    if (existingEntry) {
      return digestMatches(existingEntry.attemptTokenHash, hash)
        ? privateJson({ submitted: true })
        : privateJson({ error: "This page could not be matched to your submission." }, 409);
    }
    if (!settings.submissionsOpen) return privateJson({ error: "The book is taking a little pause from new pages." }, 403);

    let attempt = await db.submissionAttempt.findUnique({ where: { requestId: input.requestId } });
    if (attempt) {
      if (!digestMatches(attempt.tokenHash, hash) || attempt.expectedPhotoId !== input.photoId) return privateJson({ error: "This page could not be matched to your upload." }, 409);
      if (attempt.consumedAt) return privateJson({ error: "This page has already been sent." }, 409);
      if (attempt.expiresAt.getTime() <= Date.now()) return privateJson({ error: "This page expired. Refresh and try again." }, 410);
    } else {
      if (input.photoId) return privateJson({ error: "The photo upload is missing. Please send your page again." }, 409);
      const recent = await db.submissionAttempt.count({ where: { ipHash, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } });
      if (recent >= 5) return privateJson({ error: "Please wait a little before sending another page." }, 429);
      try {
        attempt = await db.submissionAttempt.create({
          data: {
            requestId: input.requestId,
            tokenHash: hash,
            ipHash,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        });
      } catch {
        attempt = await db.submissionAttempt.findUnique({ where: { requestId: input.requestId } });
        if (!attempt || !digestMatches(attempt.tokenHash, hash) || attempt.expectedPhotoId) return privateJson({ error: "This page could not be prepared. Try again." }, 409);
        if (attempt.consumedAt) return privateJson({ error: "This page has already been sent." }, 409);
      }
    }

    if (input.photoId && (!attempt.photoBytes || !attempt.photoMime || !attempt.photoSize)) {
      return privateJson({ error: "The photo is not ready yet. Please send your page again." }, 409);
    }

    try {
      await db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "singleton" FROM "reverie"."settings" WHERE "singleton" = 1 FOR SHARE`;
        const liveSettings = await tx.settings.findUnique({ where: { id: 1 }, select: { ownerId: true, submissionsOpen: true } });
        if (!liveSettings?.ownerId || liveSettings.ownerId !== process.env.OWNER_USER_ID) throw new Error("Reverie is not ready.");
        if (!liveSettings.submissionsOpen) throw new BookPausedError();

        const entry = await tx.entry.create({
          data: {
            requestId: input.requestId,
            attemptTokenHash: hash,
            ownerId: liveSettings.ownerId,
            questionnaireVersion: QUESTIONNAIRE_VERSION,
            name: input.entry.name,
            answers: input.entry.answers as Prisma.InputJsonValue,
          },
          select: { id: true },
        });

        if (input.photoId && attempt?.photoBytes && attempt.photoMime && attempt.photoSize) {
          await tx.entryPhoto.create({
            data: {
              entryId: entry.id,
              mime: attempt.photoMime,
              size: attempt.photoSize,
              bytes: attempt.photoBytes,
            },
          });
        }

        await tx.submissionAttempt.update({
          where: { requestId: input.requestId },
          data: {
            consumedAt: new Date(),
            photoBytes: null,
            photoMime: null,
            photoSize: null,
            expectedPhotoId: null,
            expectedSize: null,
            expectedMime: null,
          },
        });
      });
      return privateJson({ submitted: true }, 201);
    } catch (error) {
      if (error instanceof BookPausedError) return privateJson({ error: "The book is taking a little pause from new pages." }, 403);
      const saved = await db.entry.findUnique({ where: { requestId: input.requestId }, select: { attemptTokenHash: true } }).catch(() => null);
      if (saved && digestMatches(saved.attemptTokenHash, hash)) return privateJson({ submitted: true });
      return privateJson({ error: "Your page could not be saved just now. Your answers are still here." }, 503);
    }
  } catch {
    return privateJson({ error: "Your page could not be saved just now. Your answers are still here." }, 503);
  }
}
