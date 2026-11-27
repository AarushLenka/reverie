import { NextRequest } from "next/server";
import sharp from "sharp";
import { database } from "@/lib/database";
import { isAppConfigured } from "@/lib/env";
import { digestMatches, isUuid, originIsAllowed, privateJson, readBoundedBytes, tokenDigest } from "@/lib/http";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/questions";

export const runtime = "nodejs";

const mimeForFormat: Record<string, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!originIsAllowed(request)) return privateJson({ error: "This request could not be accepted." }, 403);
  if (!isAppConfigured()) return privateJson({ error: "Reverie is not ready to receive pages yet." }, 503);

  const { id: photoId } = await context.params;
  const requestId = request.nextUrl.searchParams.get("requestId");
  const token = request.headers.get("x-submission-token") ?? "";
  const mime = request.headers.get("content-type") ?? "";
  if (!requestId || !isUuid(requestId) || !isUuid(photoId) || !/^[a-f0-9]{64}$/.test(token) || !(IMAGE_TYPES as readonly string[]).includes(mime)) {
    return privateJson({ error: "The photo upload details were not valid." }, 400);
  }

  try {
    const db = database();
    const attempt = await db.submissionAttempt.findUnique({ where: { requestId } });
    if (!attempt || attempt.expectedPhotoId !== photoId || attempt.expectedMime !== mime || !digestMatches(attempt.tokenHash, tokenDigest(token))) {
      return privateJson({ error: "This upload could not be matched to your page." }, 403);
    }
    if (attempt.consumedAt) return privateJson({ error: "This page has already been sent." }, 409);
    if (attempt.expiresAt.getTime() <= Date.now()) return privateJson({ error: "This upload link expired. Please refresh and try again." }, 410);
    if (attempt.photoBytes) return privateJson({ uploaded: true });

    const input = await readBoundedBytes(request, MAX_IMAGE_BYTES);
    if (!input || input.byteLength !== attempt.expectedSize) return privateJson({ error: "The photo is too large or incomplete. Choose it again." }, 413);

    const processor = sharp(input, { limitInputPixels: 25_000_000, failOn: "error" });
    const metadata = await processor.metadata();
    if (!metadata.format || mimeForFormat[metadata.format] !== mime || !metadata.width || !metadata.height || metadata.width * metadata.height > 25_000_000) {
      return privateJson({ error: "This file is not a supported photo." }, 415);
    }
    const normalized = await processor.rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 80, effort: 4 }).toBuffer();
    if (!normalized.byteLength || normalized.byteLength > MAX_IMAGE_BYTES) return privateJson({ error: "The photo is still too large after resizing." }, 413);

    const result = await db.submissionAttempt.updateMany({
      where: { requestId, tokenHash: attempt.tokenHash, expectedPhotoId: photoId, photoBytes: null, expiresAt: { gt: new Date() } },
      data: { photoBytes: normalized, photoMime: "image/webp", photoSize: normalized.byteLength },
    });
    if (!result.count) return privateJson({ error: "This upload has already changed. Try sending the page again." }, 409);
    return privateJson({ uploaded: true });
  } catch {
    return privateJson({ error: "The photo could not be uploaded just now. Your page is still here." }, 503);
  }
}
