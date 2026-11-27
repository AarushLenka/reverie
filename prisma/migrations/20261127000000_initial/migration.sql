CREATE SCHEMA IF NOT EXISTS "reverie";

CREATE TABLE "reverie"."settings" (
    "singleton" INTEGER NOT NULL DEFAULT 1,
    "owner_id" UUID,
    "submissions_open" BOOLEAN NOT NULL DEFAULT false,
    "welcome_text" VARCHAR(280) NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "settings_pkey" PRIMARY KEY ("singleton"),
    CONSTRAINT "settings_singleton_check" CHECK ("singleton" = 1)
);

CREATE TABLE "reverie"."entries" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "attempt_token_hash" CHAR(64) NOT NULL,
    "owner_id" UUID NOT NULL,
    "questionnaire_version" INTEGER NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "answers" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "entries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "reverie"."entry_photos" (
    "id" UUID NOT NULL,
    "entry_id" UUID NOT NULL,
    "mime" VARCHAR(40) NOT NULL,
    "size" INTEGER NOT NULL,
    "bytes" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "entry_photos_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "entry_photos_size_check" CHECK ("size" > 0 AND "size" <= 2097152)
);

CREATE TABLE "reverie"."submission_attempts" (
    "request_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "ip_hash" CHAR(64),
    "expected_photo_id" UUID,
    "expected_size" INTEGER,
    "expected_mime" VARCHAR(40),
    "photo_bytes" BYTEA,
    "photo_mime" VARCHAR(40),
    "photo_size" INTEGER,
    "consumed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "submission_attempts_pkey" PRIMARY KEY ("request_id"),
    CONSTRAINT "submission_attempts_photo_size_check" CHECK ("photo_size" IS NULL OR ("photo_size" > 0 AND "photo_size" <= 2097152))
);

CREATE UNIQUE INDEX "settings_owner_id_key" ON "reverie"."settings"("owner_id");
CREATE UNIQUE INDEX "entries_request_id_key" ON "reverie"."entries"("request_id");
CREATE INDEX "entries_owner_id_created_at_idx" ON "reverie"."entries"("owner_id", "created_at" DESC);
CREATE UNIQUE INDEX "entry_photos_entry_id_key" ON "reverie"."entry_photos"("entry_id");
CREATE INDEX "submission_attempts_ip_hash_created_at_idx" ON "reverie"."submission_attempts"("ip_hash", "created_at");
CREATE INDEX "submission_attempts_expires_at_idx" ON "reverie"."submission_attempts"("expires_at");

ALTER TABLE "reverie"."entry_photos"
    ADD CONSTRAINT "entry_photos_entry_id_fkey"
    FOREIGN KEY ("entry_id") REFERENCES "reverie"."entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "reverie"."settings" ("singleton", "welcome_text", "updated_at")
VALUES (1, 'Some of my favourite stories have you in them. Take a little time to leave a page of your own.', CURRENT_TIMESTAMP);

-- The restricted runtime role is created manually before migration deploy.
GRANT USAGE ON SCHEMA "reverie" TO reverie_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "reverie" TO reverie_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA "reverie"
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO reverie_app;
