import { NextRequest } from "next/server";
import { database } from "@/lib/database";
import { isAppConfigured } from "@/lib/env";
import { originIsAllowed, privateJson, readBoundedJson } from "@/lib/http";
import { supabaseServer } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!originIsAllowed(request)) return privateJson({ error: "Sign-in could not be completed." }, 403);
  if (!isAppConfigured()) return privateJson({ error: "Owner access is not configured yet." }, 503);

  const body = await readBoundedJson(request, 4 * 1024);
  const parsed = loginSchema.safeParse(body.value);
  if (!body.ok || !parsed.success) return privateJson({ error: "Enter a valid email and password." }, 400);

  try {
    const supabase = await supabaseServer();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error || !data.user || data.user.id !== process.env.OWNER_USER_ID) {
      if (data.user) await supabase.auth.signOut();
      return privateJson({ error: "Those sign-in details could not open this book." }, 401);
    }
    const settings = await database().settings.findUnique({ where: { id: 1 }, select: { ownerId: true } });
    if (!settings?.ownerId || settings.ownerId !== data.user.id) {
      await supabase.auth.signOut();
      return privateJson({ error: "Owner access is not configured yet." }, 503);
    }
    return privateJson({ signedIn: true });
  } catch {
    return privateJson({ error: "Owner sign-in is unavailable right now." }, 503);
  }
}
