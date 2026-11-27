import { NextRequest } from "next/server";
import { getOwner } from "@/lib/auth";
import { database } from "@/lib/database";
import { originIsAllowed, privateJson, readBoundedJson } from "@/lib/http";
import { adminSettingsSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const owner = await getOwner();
  if (!owner) return privateJson({ error: "Sign in to change this book." }, 401);
  try {
    const settings = await database().settings.findUnique({ where: { id: 1 }, select: { submissionsOpen: true, welcomeText: true } });
    if (!settings) return privateJson({ error: "Owner settings are not configured." }, 503);
    return privateJson({ submissions_open: settings.submissionsOpen, welcome_text: settings.welcomeText });
  } catch {
    return privateJson({ error: "Owner settings could not be opened right now." }, 503);
  }
}

export async function PUT(request: NextRequest) {
  const owner = await getOwner();
  if (!owner) return privateJson({ error: "Sign in to change this book." }, 401);
  if (!originIsAllowed(request)) return privateJson({ error: "This request could not be accepted." }, 403);
  const body = await readBoundedJson(request, 4 * 1024);
  const parsed = adminSettingsSchema.safeParse(body.value);
  if (!body.ok || !parsed.success) return privateJson({ error: "Those settings were not valid." }, 400);

  try {
    await database().settings.update({ where: { id: 1 }, data: { submissionsOpen: parsed.data.submissions_open } });
    return privateJson({ saved: true, submissions_open: parsed.data.submissions_open });
  } catch {
    return privateJson({ error: "Those settings could not be saved right now." }, 503);
  }
}
