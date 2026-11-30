import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as typeof globalThis & { reveriePrisma?: PrismaClient };

export function database() {
  const connectionString = process.env.DATABASE_URL;
  const ca = process.env.SUPABASE_DB_CA?.replace(/\\n/g, "\n");
  if (!connectionString || !ca?.includes("-----BEGIN CERTIFICATE-----") || !ca.includes("-----END CERTIFICATE-----")) {
    throw new Error("Verified database TLS is not configured.");
  }
  if (!globalForPrisma.reveriePrisma) {
    const adapter = new PrismaPg({
      connectionString,
      ssl: { ca, rejectUnauthorized: true },
      max: 1,
      connectionTimeoutMillis: 5_000,
    });
    globalForPrisma.reveriePrisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.reveriePrisma;
}
