import { timingSafeEqual } from "node:crypto";
import { database } from "@/lib/database";
import { hasDatabaseConfig } from "@/lib/env";
import { privateJson } from "@/lib/http";

export const runtime = "nodejs";

function validSecret(header: string | null) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header?.startsWith("Bearer ")) return false;
  const provided = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function GET(request: Request) {
  if (!validSecret(request.headers.get("authorization"))) return privateJson({ error: "Not found." }, 404);
  if (!hasDatabaseConfig()) return privateJson({ error: "Storage is not configured." }, 503);
  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const db = database();
    const redacted = await db.submissionAttempt.updateMany({
      where: { createdAt: { lt: cutoff }, consumedAt: { not: null }, ipHash: { not: null } },
      data: { ipHash: null },
    });
    const removed = await db.submissionAttempt.deleteMany({ where: { createdAt: { lt: cutoff }, consumedAt: null } });
    return privateJson({ cleaned: true, removed: removed.count, redacted: redacted.count });
  } catch {
    return privateJson({ error: "Cleanup could not run." }, 503);
  }
}
