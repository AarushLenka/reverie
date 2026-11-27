import { NextRequest } from "next/server";
import { getOwner } from "@/lib/auth";
import { database } from "@/lib/database";
import { isUuid, privateJson } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const owner = await getOwner();
  if (!owner) return privateJson({ error: "Sign in to read this book." }, 401);
  const { id } = await context.params;
  if (!isUuid(id)) return privateJson({ error: "That photo could not be found." }, 404);

  try {
    const entry = await database().entry.findFirst({
      where: { id, ownerId: owner.id },
      select: { photo: { select: { bytes: true, mime: true, size: true } } },
    });
    if (!entry?.photo) return privateJson({ error: "That photo could not be found." }, 404);
    return new Response(entry.photo.bytes, {
      headers: {
        "Content-Type": entry.photo.mime,
        "Content-Length": String(entry.photo.size),
        "Cache-Control": "private, no-store, max-age=0",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return privateJson({ error: "That photo could not be opened right now." }, 503);
  }
}
