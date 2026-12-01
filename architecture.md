# Application architecture

## Product boundary

Reverie is one person's private slam book. Friends submit without accounts through `/sign`. The owner signs in through Supabase Auth and is the only person who can list, search, read, export, or delete pages. No submission content appears on public pages, in search indexes, analytics, logs, or static client bundles.

The implementation follows the current README architecture in [rs0125/slambook](https://github.com/rs0125/slambook): Next.js App Router on Vercel, Supabase Auth, Supabase PostgreSQL, Prisma 7 with the PostgreSQL adapter, server validation, and a restricted runtime database role. Reverie adapts the upload protocol to one optional photo stored as a private PostgreSQL blob.

## Boundaries and routes

```mermaid
flowchart LR
    Guest[Friend form] -->|Versioned answers and optional photo| PublicAPI[Same-origin submission routes]
    PublicAPI --> Validate[Zod and Sharp validation]
    Validate --> Data[Server-only Prisma services]
    Data --> Postgres[(Supabase PostgreSQL: reverie schema)]
    Owner[Owner browser] -->|Supabase Auth session| OwnerAPI[Owner-only routes]
    OwnerAPI --> Identity[Configured owner ID and settings row]
    Identity --> Data
```

- `/`, `/sign`, and the public settings endpoint never read entries.
- `/owner` requires a valid Supabase Auth identity. Every owner data route repeats the identity check; login and logout are the only public session routes. A hidden link is never treated as authorization.
- `getOwner()` compares the authenticated user with both `OWNER_USER_ID` and `reverie.settings.owner_id`.
- `robots.txt` excludes `/owner` and `/api`. Owner responses use private, no-store cache headers.
- The Supabase `reverie` schema is not exposed through the Supabase Data API. Its tables have RLS policies for the dedicated `reverie_app` PostgreSQL login only; anon and authenticated roles have no schema or table access. The app uses that login only on the server. No service-role key is used.

## Data model

- `settings` is a single row. It stores the configured owner UUID, public welcome line, and whether new submissions are open. Submissions start paused.
- `entries` stores the submitting name, versioned JSON answers, creation time, and a hash used for request idempotency. Every row also records the configured owner ID.
- `entry_responses` is a private, read-only view over `entries` that presents answer keys as columns for manual database inspection. The versioned JSON in `entries.answers` remains the source of truth; the view includes keys from questionnaire versions 1, 2, and 3 and is not exposed through the Data API.
- `entry_photos` stores at most one normalized WebP image per entry as `BYTEA`. A foreign key deletes the image when the entry is deleted.
- `submission_attempts` holds a short-lived pending upload, a token hash, and an HMAC of the request IP for rate limiting. Submitted attempts clear the photo bytes and remain as content-free tombstones so retries cannot recreate an entry after owner deletion. Daily cleanup removes abandoned attempts after 24 hours and clears old IP digests.
- `questionnaireVersion` is saved with every entry. Version 3 prompts and validation live in `src/lib/questions.ts`; the owner shelf uses the saved version to display the original version 1 or 2 wording for existing entries. Future prompt changes must keep old versions readable and preserve their stored answers.

## Guest submission lifecycle

1. The questionnaire state stays in browser memory while the friend moves between pages. An unfinished text draft is not written to local storage or sent to the server. The friend may add one optional JPEG, PNG, or WebP image.
2. The browser resizes the photo to a 2 MB maximum. The server independently limits the request, checks the declared and decoded image format, caps decoded pixels, rotates by orientation, strips metadata, and re-encodes to WebP.
3. The browser creates a random request UUID and 256-bit attempt token. The server stores only the SHA-256 token digest. Upload preparation binds a single expected photo ID, media type, and byte size to that attempt.
4. The final same-origin request validates the exact versioned answer contract and rechecks that submissions are open while holding a row lock. Entry, photo, and attempt-consumption updates happen in one database transaction.
5. Retries with the same request and token receive a minimal receipt. A different token cannot claim that request ID. Errors keep the page state in the open tab and never disclose whether another entry exists.

The public settings endpoint returns only `available`, `submissions_open`, and `welcome_text`. Missing credentials or an unbound owner row produce an unavailable response; production does not fall back to local demo data.

## Owner operations

- Supabase SSR cookies are refreshed by `src/proxy.ts`; server routes verify the user with `auth.getUser()`.
- Owner APIs support entry listing and content search, detail reads, private photo streaming, JSON backup export with photos, pause/open submissions, and deletion.
- All entry reads and mutations filter by the authenticated owner ID. Export and media are private and non-cacheable. Deletion cascades to the photo row.
- Login is allowlisted to the single configured Auth UUID. There is no sign-up or user-management flow.

## Deployment and credentials

- Vercel runs Node.js routes. `DATABASE_URL` is the restricted `reverie_app` transaction-pooler connection; the Prisma PostgreSQL adapter uses a one-connection pool per warm function and verifies TLS with the Supabase root CA in `SUPABASE_DB_CA`. Keep `sslmode` out of `DATABASE_URL` so node-postgres does not replace the adapter's verified SSL settings.
- `DIRECT_URL` is an administrator/session connection for local Prisma migrations. It is not required by the runtime and must not be put in Vercel.
- Required runtime variables: `DATABASE_URL`, `SUPABASE_DB_CA`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `OWNER_USER_ID`, exact `APP_ORIGIN`, and `RATE_LIMIT_SECRET`. `CRON_SECRET` is required for the Vercel cleanup cron.
- Secrets live in `.env.local` during local setup and Vercel's environment settings in production. `.env.example` contains names and placeholders only.
- Before migration deploy, run `scripts/prepare-supabase.sql` as the database administrator with a newly generated runtime-role password. Apply committed migrations using `DIRECT_URL`, create the owner in Supabase Auth, then bind that UUID to the singleton settings row.
- Do not expose the custom schema through Supabase's Data API or grant runtime access to Supabase system schemas.

Production activation and live verification require the owner's Supabase project, Auth UUID, database passwords, domain, and Vercel environment. Until these values are supplied, the application stays closed to submissions and owner access.
