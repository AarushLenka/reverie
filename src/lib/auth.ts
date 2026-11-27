import "server-only";

import { redirect } from "next/navigation";
import { database } from "@/lib/database";
import { isAppConfigured } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";

export type OwnerIdentity = { id: string; email: string | null };

export async function getOwner(): Promise<OwnerIdentity | null> {
  if (!isAppConfigured()) return null;
  try {
    const supabase = await supabaseServer();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user || data.user.id !== process.env.OWNER_USER_ID) return null;

    const settings = await database().settings.findUnique({ where: { id: 1 }, select: { ownerId: true } });
    if (!settings?.ownerId || settings.ownerId !== data.user.id) return null;
    return { id: data.user.id, email: data.user.email ?? null };
  } catch {
    return null;
  }
}

export async function requireOwnerPage() {
  const owner = await getOwner();
  if (!owner) redirect("/owner/sign-in");
  return owner;
}
