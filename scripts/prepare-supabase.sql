-- Run this once in the Supabase SQL editor as the project database administrator.
-- Replace the password with `openssl rand -hex 32` before running it.
CREATE SCHEMA IF NOT EXISTS "reverie";

CREATE ROLE reverie_app
  LOGIN
  NOINHERIT
  PASSWORD 'REPLACE_WITH_A_LONG_RANDOM_PASSWORD';

GRANT CONNECT ON DATABASE postgres TO reverie_app;
GRANT USAGE ON SCHEMA "reverie" TO reverie_app;
ALTER ROLE reverie_app SET search_path = reverie;

-- Prisma migrations run as the Supabase database administrator. The migration
-- grants existing tables, and this default privilege covers later tables too.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA "reverie"
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO reverie_app;
