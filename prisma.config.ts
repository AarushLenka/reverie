import { defineConfig } from "prisma/config";

try { process.loadEnvFile(".env.local"); } catch { /* Optional local credentials. */ }
try { process.loadEnvFile(".env"); } catch { /* Optional local credentials. */ }

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DIRECT_URL ?? "" },
});
