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
  } catch {
    return NextResponse.json({ available: false, submissions_open: false, welcome_text: DEFAULT_WELCOME }, { headers: { "Cache-Control": "no-store" } });
  }
}
