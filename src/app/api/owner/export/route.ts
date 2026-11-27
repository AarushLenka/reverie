import { getOwner } from "@/lib/auth";
import { database } from "@/lib/database";
import { privateJson } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const owner = await getOwner();
  if (!owner) return privateJson({ error: "Sign in to export this book." }, 401);

  try {
    const db = database();
    const encoder = new TextEncoder();
    let cursor: { createdAt: Date; id: string } | undefined;
    let first = true;
    let firstEntry = true;
    let finished = false;
    const data = new ReadableStream<Uint8Array>({
      async pull(controller) {
        if (finished) return;
        try {
          if (first) {
            controller.enqueue(encoder.encode(`{"product":"Reverie","exportedAt":${JSON.stringify(new Date().toISOString())},"entries":[`));
            first = false;
          }
          const rows = await db.entry.findMany({
            where: {
              ownerId: owner.id,
              ...(cursor ? {
                OR: [
                  { createdAt: { gt: cursor.createdAt } },
                  { createdAt: cursor.createdAt, id: { gt: cursor.id } },
                ],
              } : {}),
            },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            take: 10,
            select: {
              id: true,
              name: true,
              answers: true,
              questionnaireVersion: true,
              createdAt: true,
              photo: { select: { mime: true, bytes: true } },
            },
          });
          for (const { photo, ...entry } of rows) {
            const value = {
              ...entry,
              photo: photo ? { mime: photo.mime, data: `data:${photo.mime};base64,${Buffer.from(photo.bytes).toString("base64")}` } : null,
            };
            controller.enqueue(encoder.encode(`${firstEntry ? "" : ","}${JSON.stringify(value)}`));
            firstEntry = false;
            cursor = { createdAt: entry.createdAt, id: entry.id };
          }
          if (rows.length < 10) {
            controller.enqueue(encoder.encode("]}"));
            finished = true;
            controller.close();
          }
        } catch {
          finished = true;
          controller.error(new Error("The backup could not be completed."));
        }
      },
    });
    return new Response(data, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="reverie-backup.json"',
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return privateJson({ error: "The book could not be exported right now." }, 503);
  }
}
