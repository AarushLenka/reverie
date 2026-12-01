# Reverie

Reverie is a personal slam book for stories from your friends. Friends can leave a page through a shareable link without creating an account. Only the owner can read, search, export, or delete saved pages.

The app is built for Vercel with Next.js, Supabase Auth, Supabase PostgreSQL, and Prisma. Submitted answers and an optional single photo are stored in the cloud database. Photos are private PostgreSQL blobs, normalized to WebP, limited to 2 MB, and deleted with their entry. No Supabase Storage public URL or service-role key is used.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

Open the same host configured in `APP_ORIGIN`, usually [http://127.0.0.1:3000](http://127.0.0.1:3000). Without cloud credentials the guest page stays in an unavailable state. Answers remain in the open tab and are not saved on the device; a page is persisted only after a successful send.

Copy `.env.example` to `.env.local` and fill in the Supabase values before connecting a project. `.env.local` is ignored by Git. The public guest flow fails closed if the database, owner identity, auth settings, app origin, or rate-limit secret is missing.

## Supabase setup

1. Create a Supabase project and an owner user in Supabase Auth. Turn off public sign-ups; Reverie has no guest or owner registration route.
2. Generate a password with `openssl rand -hex 32`, put it in `scripts/prepare-supabase.sql`, and run the SQL once as the database administrator. Keep that password for the restricted `reverie_app` runtime role.
3. Download the PostgreSQL root certificate (`prod-ca-2021.crt`) from the project's Database Settings under SSL Configuration. Put its complete PEM contents in `SUPABASE_DB_CA`.
4. Copy the transaction pooler URL for `reverie_app` into `DATABASE_URL`. Use port `6543` and `pgbouncer=true`; leave `sslmode` out because the Prisma adapter receives the certificate directly and verifies it. The adapter keeps one client connection per warm Vercel function.
5. Copy a direct or session-pooler administrator URL into `DIRECT_URL` locally. Set `sslmode=verify-full` and `sslrootcert` to the downloaded certificate's absolute path, then run `npm run db:deploy`. Do not put `DIRECT_URL` in Vercel; it is used only for migrations.
6. Copy the Supabase project URL, publishable key, and owner user's Auth UUID into `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `OWNER_USER_ID`.
7. In Supabase SQL Editor, bind the same owner UUID to the singleton settings row:

   ```sql
   UPDATE reverie.settings
   SET owner_id = '<owner-auth-uuid>'
   WHERE singleton = 1;
   ```

8. Add the production site's exact origin to `APP_ORIGIN`, such as `https://your-domain.example`. The owner can open submissions from `/owner` after signing in. New submissions remain paused until then.
9. Set unique `RATE_LIMIT_SECRET` and `CRON_SECRET` values (each can use `openssl rand -hex 32`). Add every runtime variable except `DIRECT_URL` to the Vercel project's production environment settings, then deploy.

The `reverie` Postgres schema is intentionally not needed by Supabase's Data API. Leave it out of Supabase's exposed schemas. The application connects directly to Postgres through `reverie_app`, which has table access only to this app schema. Keep the Supabase administrator password, `DIRECT_URL`, and all auth and signing values out of Git and browser code.

To review submissions in a flat table, open the Supabase SQL Editor and run:

```sql
SELECT *
FROM reverie.entry_responses
ORDER BY created_at DESC;
```

Each row is one submission, with the submitter name and answer fields in separate columns. `entries.answers` remains the canonical versioned record; `entry_responses` is a private read-only view and must stay outside the Data API's exposed schemas.

## Prisma and Vercel

`prisma/schema.prisma` and ordered migrations define the app's PostgreSQL data. `npm run db:deploy` applies committed migrations using `DIRECT_URL`. The Vercel build runs `prisma generate` but does not run migrations or write demo data. API routes that use Prisma or Sharp run on the Node.js runtime.

Vercel runs the configured `/api/cron/cleanup` schedule in production and sends the `Authorization: Bearer $CRON_SECRET` header. The route removes abandoned photo uploads after a day and clears old rate-limit IP digests. Consumed request tombstones remain so a deleted page cannot be recreated by replaying an old submission.

## Privacy and data handling

- Public routes never list or fetch saved entries. `/api/settings` returns only availability, the welcome line, and the submissions switch.
- Every owner read, export, photo request, settings change, and deletion checks the Supabase Auth user against both `OWNER_USER_ID` and `reverie.settings.owner_id`.
- Guest answers are validated on the server. Upload bodies are bounded, image bytes are decoded and re-encoded by Sharp, and the stored image has metadata removed.
- The browser holds an unfinished entry only in memory. A photo is uploaded only when the friend sends the page.
- Owner export downloads a JSON backup containing answers and any photo as a data URL. Deleting an entry also deletes its photo.
- Database and route errors return generic messages; submitted answers, tokens, and photo bytes are not logged.

## Project commands

```sh
npm run typecheck
npm run build
npm run db:status
npm run db:deploy
```

Production is deployed at the Vercel URL. Supabase connectivity and the public settings route are verified, and submissions are open. The owner can sign in at `/owner` to review pages or pause the form. No test suite has been added, setup did not create a sample entry, and owner sign-in was not exercised.
