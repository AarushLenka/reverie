import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as typeof globalThis & { reveriePrisma?: PrismaClient };

export function database() {
  if (!process.env.DATABASE_URL) throw new Error("Database is not configured.");
  if (!globalForPrisma.reveriePrisma) {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL,
      max: 1,
      connectionTimeoutMillis: 5_000,
    });
    globalForPrisma.reveriePrisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.reveriePrisma;
}
