# Application architecture

## Direction

Use the linked [rs0125/slambook](https://github.com/rs0125/slambook) as the product and security reference. Its README describes a single-owner book: guests submit without accounts, the owner signs in to manage entries, public pages never list submissions, and the server validates and stores each entry. Adapt that boundary to this project rather than copying every operational detail.

The existing repository has no application scaffold yet. Before implementation, inspect available tooling and then establish a small TypeScript web app using the stack indicated by `aethetic.txt`: React, TypeScript, Tailwind CSS, and a shadcn-compatible component layout. Prefer Next.js App Router so guest submission and owner operations can use server routes and server-only modules. Keep the page-turn effect in a focused component, separate from form state and persistence.

## Main boundaries

```mermaid
flowchart LR
    Guest[Guest book form] -->|Versioned answers| Submit[Server submission route]
    Owner[Owner dashboard] -->|Authenticated session| Admin[Owner-only routes]
    Submit --> Validate[Shared schema and validation]
    Admin --> Validate
    Validate --> Data[Server-only data services]
    Data --> Store[(Private database and media)]
    Owner --> Auth[Owner authentication]
    Admin --> Auth
```

- Public routes render the cover, questionnaire, review, and submission receipt. They do not read or list saved entries.
- Guest submission routes accept only the documented questionnaire contract, validate it on the server, apply bounded upload rules, and save atomically.
- Owner routes verify the signed-in identity on the server for every read or mutation. Hiding dashboard links in the UI is not authorization.
- Server-only data services own database access, exports, and deletion. Browser components never import database clients or secrets.
- Shared question and validation definitions provide consistent labels and types. Persist a questionnaire version with each entry so future edits do not reinterpret old answers.

## Suggested source layout

```text
src/app/                   Public pages, owner pages, and route handlers
src/components/book/       Book shell, cover, page-turn presentation
src/components/forms/      Questionnaire fields, progress, review, receipt
src/components/ui/         Reusable shadcn-compatible primitives
src/lib/questions.ts       Versioned question definitions and answer types
src/lib/validation.ts      Server input schemas and bounds
src/lib/auth/              Owner session helpers
src/lib/data/              Server-only entry, settings, and media services
src/lib/storage/           Private media access
src/styles/                Global styles and design tokens
public/                    Local fonts, textures, and original illustrations
docs/                      Product, architecture, and implementation notes
```

Adjust paths to the scaffold's conventions if it uses a `src/` alias or another valid app-router layout. Keep boundaries intact if filenames differ.

## Initial data model

- `settings`: one owner identity, welcome copy, and a switch to pause new submissions.
- `entries`: identity fields the owner chooses to collect, answer payload, questionnaire version, and creation time.
- `entry_media`: optional ordered image references and captions associated with an entry.

Keep answer payloads structured and validate them against the saved questionnaire version. Do not collect contact details or photos by default unless the owner wants those fields. If photos are enabled, store them privately, impose small count and byte limits, validate actual file contents, and expose them only through owner-authorized reads. Decide the final database and media provider during scaffold review, before creating production credentials.

## Submission lifecycle

1. The browser holds answers while the friend moves through the book and review pages. A local draft may preserve text across refresh; do not put photos or sensitive answers into URLs.
2. The browser sends a versioned submission to a same-origin server route.
3. The server checks request bounds, origin policy, schema, submission availability, and upload constraints.
4. The server writes the entry and media references as one transaction, or uses a pending-upload flow with explicit expiry and cleanup if the selected media provider requires it.
5. The server returns a minimal receipt. The public response never contains other entries or owner-only data.

## Security and privacy requirements

- Require owner authentication for every entry list, detail, media, export, settings, and delete operation.
- Keep the owner identity fixed through configuration or a protected settings record; do not add public registration.
- Use parameterized database access and server-side validation. Enforce size and count limits independently of browser checks.
- Prevent cross-site mutations with same-origin checks and appropriate CSRF protection for authenticated operations.
- Return private, non-cacheable responses for entry and media data. Avoid logging submitted answers, tokens, or image bytes.
- Use private storage policies or server-proxied media reads. Never put service credentials in `NEXT_PUBLIC_*` variables.
- Provide a way to pause submissions and a clear unavailable state when storage is not configured.
- Define retention, export, and deletion behavior before launch. Deleting an entry should also remove its private media.

## Local development and production

Follow the reference repo's useful separation between local development and production data. The local environment should run without live credentials and should use clearly fictional sample entries or a safe empty state. Production must fail closed when required database or owner-auth configuration is missing; it must not silently write to demo storage. Keep secrets in ignored local configuration and the host's secret manager. Track schema changes as ordered migrations once a database is selected.

## Decisions to confirm during implementation

- Database and owner authentication provider, based on the deployment target.
- Whether guests may upload photos, and the allowed types/count/size.
- Which identity fields to collect and whether the book is invite-link only or broadly shareable.
- Whether local draft persistence is wanted on shared devices.
- Hosting and deployment target.
