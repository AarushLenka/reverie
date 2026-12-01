# Implementation plan

This plan records the shipped code and the external setup needed to activate it. Preserve the reference files `aethetic.txt` and `book.md` as source material.

## Phase 0: direction and constraints

**Status: complete**

- Read the design references and the README from `rs0125/slambook`.
- Record the doodle notebook direction in `design.md`.
- Set the single-owner privacy boundary in `architecture.md`.

## Phase 1: inspect and scaffold

**Status: complete**

- Set up the Next.js App Router, TypeScript, Tailwind CSS, and shadcn-compatible UI structure.
- Add design tokens, a responsive book shell, and a local-only cover-to-sample-page interaction.
- Document local run instructions without requiring live credentials.

## Phase 2: book navigation and visual system

**Status: complete**

- Build the cover, paper leaves, spine, page number, progress, and page-turn transition.
- Add back/continue controls, keyboard navigation, focus management, reduced motion, and a narrow-screen single page.
- Add original SVG doodles and check the shell at phone and desktop widths.

## Phase 3: questionnaire and review

**Status: complete**

- Keep questionnaire version 3 in `src/lib/questions.ts`: name, birthday, how we met, optional first impressions, optional surprising fact about Aarush, favourite shared memory, optional reminder about the friendship, song recommendation, photo, a note for a few years from now, and optional social handle.
- Keep version 1 and 2 prompt wording available so existing entries remain readable in the owner shelf.
- Add required-field validation, preserved in-memory answers across pages, one optional photo, review, submit state, and receipt.
- Keep incomplete text and photo drafts in the open browser tab only. Submitted data goes to the private cloud database.

## Phase 4: persistence and owner access

**Status: complete (implementation)**

- Add Prisma 7 schema/migration for Supabase PostgreSQL and a restricted runtime database role.
- Add Supabase Auth allowlisting, server-only data access, request bounds, rate limiting, idempotent submission, and pause control.
- Store one normalized private photo per entry in PostgreSQL and cascade it on deletion.
- Add owner listing/search/detail, private media, JSON export, pause/open controls, and delete.
- Keep all cloud operations closed when configuration is absent or owner identity is not bound.
- Enable RLS on app tables with policies scoped to the restricted `reverie_app` role.
- Add the private `entry_responses` view for flat SQL inspection while preserving versioned JSON answers as the source of truth and keeping the schema out of the Data API.

**Cloud status (2026-11-30):** the Supabase project is active; the restricted runtime role, migrations, and RLS policies are applied; the single owner Auth UUID is bound; verified TLS is configured in Vercel; and `/api/settings` confirms the owner binding. The production site is public and submissions are open for friends.

## Phase 5: launch preparation

**Status: deployed; owner sign-in remains for the owner**

- Add `.env.example`, Supabase setup SQL, migration instructions, Vercel cron cleanup, and a deployment runbook.
- Document the data collected, where it is stored, owner backup, pause behavior, and deletion behavior.
- Keep production fail-closed; no demo storage or credentials are configured in this repository.

## Phase 6: doodle-crew hero, grunge 3D scrapbook, and theme support

**Status: complete**

- Replace the landing page with a non-scrollable, navbar-free Doodle Crew hero (`Aarush's slam book`) holding the `Sign the slam book`, `Owner shelf`, and theme toggle actions.
- Keep the book hidden on `/` so the slam book only appears when opening `/sign`.
- Restyle the 3D `PageFlipBook` and mobile fallback in a grunge Doodle-Crew scrapbook aesthetic, using Google Fonts `Covered By Your Grace` as the site-wide default while keeping the `REVERIE` wordmark lettering.
- Add full Light and Dark mode across all routes, default new visitors to Light, preserve an explicit saved preference, and polish mobile responsiveness.

**Activation steps:** the owner signs in at `/owner` to review submissions and pause the form when needed. Verified database connectivity and the public settings route are confirmed; no real entry or owner export was created during setup, and owner sign-in was not exercised.

## Scope guardrails

- Keep page turning as presentation around ordinary accessible form controls. It is never the only way to navigate or submit.
- Never add public entry pages, guest accounts, AI summaries, or social features without a new request.
- Keep old answers tied to their questionnaire version when prompts change.
- Keep photos optional, limited to one per entry, private, size-bounded, and deleted with their entry.
- Commit each completed phase or other coherent milestone with an explicit-path Conventional Commit. Do not push without a request.
