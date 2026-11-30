import { NextResponse } from "next/server";
import { database } from "@/lib/database";
import { isAppConfigured } from "@/lib/env";
import { DEFAULT_WELCOME } from "@/lib/questions";

export const runtime = "nodejs";

export async function GET() {
  if (!isAppConfigured()) {
    return NextResponse.json({ available: false, submissions_open: false, welcome_text: DEFAULT_WELCOME }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const settings = await database().settings.findUnique({ where: { id: 1 }, select: { ownerId: true, submissionsOpen: true, welcomeText: true } });
    const available = Boolean(settings?.ownerId && settings.ownerId === process.env.OWNER_USER_ID);
    return NextResponse.json({
      available,
      submissions_open: available && settings?.submissionsOpen === true,
      welcome_text: available ? settings?.welcomeText : DEFAULT_WELCOME,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const details = error && typeof error === "object" ? error as {
      name?: unknown;
      code?: unknown;
      errorCode?: unknown;
      cause?: { name?: unknown; code?: unknown };
    } : {};
    console.error("Settings lookup failed", {
      name: typeof details.name === "string" ? details.name : "UnknownError",
      code: typeof details.code === "string" ? details.code : undefined,
      errorCode: typeof details.errorCode === "string" ? details.errorCode : undefined,
      causeName: typeof details.cause?.name === "string" ? details.cause.name : undefined,
      causeCode: typeof details.cause?.code === "string" ? details.cause.code : undefined,
    });
    return NextResponse.json({ available: false, submissions_open: false, welcome_text: DEFAULT_WELCOME }, { headers: { "Cache-Control": "no-store" } });
  }
}
