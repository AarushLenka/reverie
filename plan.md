# Implementation plan

This plan turns the aesthetic and interaction references into reviewable stages. Keep the status current as work lands.

## Phase 0: direction and constraints

**Status: complete**

- Read `aethetic.txt`, `book.md`, and the README from `rs0125/slambook`.
- Record the doodle notebook direction in `design.md`.
- Define the guest submission and owner-only boundaries in `architecture.md`.
- Preserve the reference files as source material; do not copy their demo content or embedded component wholesale.

## Phase 1: inspect and scaffold

**Status: complete**

- Inspect repository conventions, installed runtimes, and deployment target before choosing package versions or adding dependencies.
- Scaffold a TypeScript React application with an App Router, Tailwind CSS, and a shadcn-compatible UI structure.
- Set up design tokens for paper, ink, accents, type, page dimensions, and focus states.
- Create a working home route and a small responsive book shell with an original cover.
- Add a local-only cover-to-sample-page interaction with keyboard focus management and a reduced-motion path. The sample contains no friend prompts or saved entries.
- Add local run instructions. No production services or credentials are configured.

**Exit condition:** met. The app starts locally; the cover and sample interior page render at desktop and phone widths; no live service credentials are needed.

## Phase 2: book navigation and visual system

**Status: complete**

- Build the cover, page surface, spine, page number, progress marker, and restrained page-turn transitions.
- Add next/back buttons and keyboard navigation. Keep a non-animated path and honor reduced motion.
- Add a small set of original SVG doodles and reuse them as accents, not as page clutter.
- Check focus, contrast, labels, and narrow-screen layout while the page shell is still small.

**Exit condition:** every page can be reached by controls and keyboard, and the layout remains readable without animation.

## Phase 3: questionnaire and review

**Status: queued**

- Agree the final prompts and required/optional fields before implementing them.
- Define the question list, answer types, validation, and questionnaire version in one module.
- Group prompts into short book pages, preserve answers while navigating, and show field-level errors.
- Add a review page and a clear submit action, followed by a friendly receipt page.

**Exit condition:** a friend can complete, revisit, review, and correct an entry without losing answers.

## Phase 4: persistence and owner access

**Status: queued**

- Select database, owner authentication, media policy, and hosting based on the deployment target.
- Add ordered schema migrations and server-only data services.
- Implement guest submission with server validation, request bounds, duplicate/retry behavior, and a pause-submissions setting.
- Implement authenticated owner listing, detail, search, export, and deletion. Keep every read and mutation owner-checked on the server.
- Add private media only if the owner chooses to collect photos.

**Exit condition:** guest submissions persist; unauthorized requests cannot read or mutate entries; owner deletion removes associated media.

## Phase 5: launch preparation

**Status: queued**

- Configure production secrets outside Git and verify that production cannot fall back to local demo data.
- Confirm privacy copy, submission availability behavior, backup/export path, and deletion behavior.
- Verify the public flow and owner flow on target browsers and devices when the owner requests verification.
- Update README run/deploy instructions and record remaining limitations.

**Exit condition:** the owner can operate the private book and share the guest link with a clear understanding of what data is collected and where it is stored.

## Scope guardrails

- Keep the 3D book effect a presentation layer around a normal form. Do not tie persistence or validation to animation state.
- Do not add AI summaries, public profile pages, social features, or guest accounts without a new request.
- Keep the first release small. Add photos only after deciding privacy, storage, size limits, and deletion behavior.
- Commit each completed phase or other coherent milestone with a focused Conventional Commit.
