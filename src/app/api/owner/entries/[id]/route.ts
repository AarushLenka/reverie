import { NextRequest } from "next/server";
import { getOwner } from "@/lib/auth";
import { database } from "@/lib/database";
import { isUuid, privateJson } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const owner = await getOwner();
  if (!owner) return privateJson({ error: "Sign in to read this book." }, 401);
  const { id } = await context.params;
  if (!isUuid(id)) return privateJson({ error: "That page could not be found." }, 404);

  try {
    const entry = await database().entry.findFirst({
      where: { id, ownerId: owner.id },
      select: {
        id: true,
        name: true,
        answers: true,
        questionnaireVersion: true,
        createdAt: true,
        photo: { select: { mime: true, size: true } },
      },
    });
    return entry ? privateJson({ entry }) : privateJson({ error: "That page could not be found." }, 404);
  } catch {
    return privateJson({ error: "That page could not be opened right now." }, 503);
  }
}
