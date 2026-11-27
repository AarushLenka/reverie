import { NextRequest } from "next/server";
import { isAppConfigured } from "@/lib/env";
import { originIsAllowed, privateJson } from "@/lib/http";
import { supabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!originIsAllowed(request)) return privateJson({ error: "Sign-out could not be completed." }, 403);
  if (isAppConfigured()) {
    try {
      const supabase = await supabaseServer();
      await supabase.auth.signOut();
    } catch {
      return privateJson({ error: "Sign-out could not be completed." }, 503);
    }
  }
  return privateJson({ signedOut: true });
}
