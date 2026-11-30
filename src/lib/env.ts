import "server-only";

export function hasDatabaseConfig() {
  const ca = process.env.SUPABASE_DB_CA?.replace(/\\n/g, "\n");
  return Boolean(
    process.env.DATABASE_URL &&
    ca?.includes("-----BEGIN CERTIFICATE-----") &&
    ca.includes("-----END CERTIFICATE-----"),
  );
}

export function hasAuthConfig() {
  const supabaseUrl = process.env.SUPABASE_URL;
  let validSupabaseUrl = false;
  try {
    const parsed = new URL(supabaseUrl ?? "");
    const localHttp = parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
    validSupabaseUrl = (parsed.origin === supabaseUrl && !parsed.username && !parsed.password) && (parsed.protocol === "https:" || localHttp);
  } catch {
    validSupabaseUrl = false;
  }
  return Boolean(
    validSupabaseUrl &&
    process.env.SUPABASE_PUBLISHABLE_KEY &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(process.env.OWNER_USER_ID ?? "") &&
    appOrigin() &&
    (process.env.RATE_LIMIT_SECRET?.length ?? 0) >= 32,
  );
}

export function isAppConfigured() {
  return hasDatabaseConfig() && hasAuthConfig() && (process.env.CRON_SECRET?.length ?? 0) >= 32;
}

export function appOrigin() {
  const value = process.env.APP_ORIGIN;
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.origin !== value || (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1")) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}
