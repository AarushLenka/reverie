import { NextRequest } from "next/server";
import { getOwner } from "@/lib/auth";
import { database } from "@/lib/database";
import { isUuid, originIsAllowed, privateJson, readBoundedJson } from "@/lib/http";
import { z } from "zod";

export const runtime = "nodejs";

async function listEntries(ownerId: string, query: string) {
  try {
    const entries = await database().entry.findMany({
      where: { ownerId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        answers: true,
        questionnaireVersion: true,
        createdAt: true,
        photo: { select: { mime: true, size: true } },
      },
    });
    const matching = entries.filter((entry) => !query || `${entry.name} ${JSON.stringify(entry.answers)}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
    const summaries = matching.map(({ answers: _answers, photo, ...entry }) => ({ ...entry, hasPhoto: Boolean(photo) }));
    return privateJson({
      entries: summaries,
      totalEntries: entries.length,
      totalPhotos: entries.filter((entry) => Boolean(entry.photo)).length,
    });
  } catch {
    return privateJson({ error: "The book could not be opened right now." }, 503);
  }
}

export async function GET() {
  const owner = await getOwner();
  if (!owner) return privateJson({ error: "Sign in to read this book." }, 401);
  return listEntries(owner.id, "");
}

export async function POST(request: NextRequest) {
  const owner = await getOwner();
  if (!owner) return privateJson({ error: "Sign in to search this book." }, 401);
  if (!originIsAllowed(request)) return privateJson({ error: "This request could not be accepted." }, 403);
  const body = await readBoundedJson(request, 2 * 1024);
  const parsed = z.object({ query: z.string().max(100) }).strict().safeParse(body.value);
  if (!body.ok || !parsed.success) return privateJson({ error: "That search could not be used." }, 400);
  return listEntries(owner.id, parsed.data.query.trim());
}

export async function DELETE(request: NextRequest) {
  const owner = await getOwner();
  if (!owner) return privateJson({ error: "Sign in to change this book." }, 401);
  if (!originIsAllowed(request)) return privateJson({ error: "This request could not be accepted." }, 403);
  const id = request.nextUrl.searchParams.get("id");
  if (!id || !isUuid(id)) return privateJson({ error: "Choose an entry to delete." }, 400);

  try {
    const deleted = await database().entry.deleteMany({ where: { id, ownerId: owner.id } });
    return deleted.count ? privateJson({ deleted: true }) : privateJson({ error: "That page could not be found." }, 404);
  } catch {
    return privateJson({ error: "That page could not be deleted right now." }, 503);
  }
}
