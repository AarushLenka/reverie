# Project instructions

The project is called **Reverie**. Use this name consistently in product copy, documentation, and the interface unless the owner changes it.

## Before changing the project

- Read `design.md` for the visual and interaction direction.
- Read `architecture.md` for the application boundaries and data rules.
- Read `plan.md` for the agreed phases and current status.
- Treat `aethetic.txt` and `book.md` as reference material. `aethetic.txt` is misspelled in the repository; keep that filename until the owner asks to rename it.
- Keep the experience personal, playful, and easy to use. Do not add features that expose entries publicly or require friends to create accounts unless the owner changes the brief.

## Product boundaries

- This is a personal slam book. Friends can submit an entry through a shareable link. Only the owner can read, search, export, or delete submissions.
- Do not put submission content in public routes, public search indexes, analytics payloads, logs, or client-side bundles.
- Validate all submitted data on the server. Treat uploaded files and all browser input as untrusted.
- Keep owner credentials, database credentials, and signing secrets out of source control and browser code.
- Keep the question list and its version in one shared source of truth. Preserve old entries when questions change.
- Build the page-turn interaction with accessible controls and a reduced-motion path. Never make page turning the only way to navigate or submit.

## Implementation workflow

- Inspect the current tree and `git status` before editing. Preserve unrelated user changes.
- Work in small, reviewable increments. Update `plan.md` when a phase changes status or a decision changes.
- Prefer the simplest implementation that meets the product and privacy requirements. Do not add dependencies without a clear need.
- Do not create tests or run test suites unless the owner asks for testing or verification. When asked, report exactly which commands ran and their results.
- Before a commit, review the staged diff and ensure it contains only the intended files. Never stage unrelated or pre-existing untracked files.

## Version control

- The owner has asked for ongoing, orderly commits. Commit each coherent, reviewable project milestone after its changes are complete.
- Use a short Conventional Commit subject, such as `docs: define slam book direction` or `feat: add guest entry flow`.
- Stage explicit paths, inspect the staged summary and diff, then commit. Do not use blanket staging when unrelated changes may exist.
- Do not add the agent or Codex as a repository collaborator, contributor, co-author, or GitHub user. Do not push unless the owner asks.
- Preserve the owner's configured Git identity. Do not change commit identity to claim authorship or collaboration.

## Completion notes

Summarize the change, list the commit hash when committed, and distinguish checks that ran from checks that were not requested.
