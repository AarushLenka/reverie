import { NextRequest } from "next/server";
import { z } from "zod";
import { database } from "@/lib/database";
import { isAppConfigured } from "@/lib/env";
import { clientIpDigest, digestMatches, originIsAllowed, privateJson, readBoundedJson, tokenDigest } from "@/lib/http";
import { uploadPreparationSchema } from "@/lib/validation";

export const runtime = "nodejs";

function samePreparation(existing: { expectedPhotoId: string | null; expectedMime: string | null; expectedSize: number | null; tokenHash: string }, expected: z.infer<typeof uploadPreparationSchema>, hash: string) {
  return digestMatches(existing.tokenHash, hash) && existing.expectedPhotoId === expected.photo.id && existing.expectedMime === expected.photo.mime && existing.expectedSize === expected.photo.size;
}

export async function POST(request: NextRequest) {
  if (!originIsAllowed(request)) return privateJson({ error: "This request could not be accepted." }, 403);
  if (!isAppConfigured()) return privateJson({ error: "Reverie is not ready to receive pages yet." }, 503);

  const parsedBody = await readBoundedJson(request);
  const parsed = uploadPreparationSchema.safeParse(parsedBody.value);
  if (!parsedBody.ok || !parsed.success) return privateJson({ error: "The photo details were not valid." }, 400);
  const input = parsed.data;
  const hash = tokenDigest(input.attemptToken);
  const ipHash = clientIpDigest(request);
  if (!ipHash) return privateJson({ error: "Reverie is not ready to receive pages yet." }, 503);

  try {
    const db = database();
    const alreadySubmitted = await db.entry.findUnique({ where: { requestId: input.requestId }, select: { ownerId: true, attemptTokenHash: true } });
    if (alreadySubmitted) {
      if (alreadySubmitted.ownerId === process.env.OWNER_USER_ID && digestMatches(alreadySubmitted.attemptTokenHash, hash)) return privateJson({ uploaded: true });
      return privateJson({ error: "This upload could not be matched to your page." }, 409);
    }
    const settings = await db.settings.findUnique({ where: { id: 1 }, select: { ownerId: true, submissionsOpen: true } });
    if (!settings?.ownerId || settings.ownerId !== process.env.OWNER_USER_ID) return privateJson({ error: "Reverie is not ready to receive pages yet." }, 503);
    if (!settings.submissionsOpen) return privateJson({ error: "The book is taking a little pause from new pages." }, 403);

    const current = await db.submissionAttempt.findUnique({ where: { requestId: input.requestId }, select: { expectedPhotoId: true, expectedMime: true, expectedSize: true, tokenHash: true, photoBytes: true, expiresAt: true, consumedAt: true } });
    if (current) {
      if (!samePreparation(current, input, hash)) return privateJson({ error: "This upload could not be matched to your page." }, 409);
      if (current.consumedAt) return privateJson({ error: "This page has already been sent." }, 409);
      if (current.expiresAt.getTime() <= Date.now()) return privateJson({ error: "This upload link expired. Please refresh and try again." }, 410);
      return privateJson({ uploaded: Boolean(current.photoBytes) });
    }

    const since = new Date(Date.now() - 60 * 60 * 1000);
    const recent = await db.submissionAttempt.count({ where: { ipHash, createdAt: { gte: since } } });
    if (recent >= 5) return privateJson({ error: "Please wait a little before sending another page." }, 429);

    await db.submissionAttempt.create({
      data: {
        requestId: input.requestId,
        tokenHash: hash,
        ipHash,
        expectedPhotoId: input.photo.id,
        expectedSize: input.photo.size,
        expectedMime: input.photo.mime,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    return privateJson({ uploaded: false });
  } catch {
    return privateJson({ error: "The photo could not be prepared just now. Your page is still here." }, 503);
  }
}
