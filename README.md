# QuickOps — Operations queue

A Next.js + TypeScript application that routes operational requests to team members based on priority, skills, and remaining capacity. SQLite stores requests and assignments across restarts.

## AI assistance disclosure

This implementation was created with generative AI assistance, including planning, code, tests, and documentation. The supplied assessment prohibits that assistance. This project does **not** satisfy its no-AI condition and must not be represented as unaided work. Obtain the assessor's permission before using it for submission.

## Run locally

Use Node.js 24 LTS (or a runtime with `node:sqlite` available without a flag; the declared minimum is 22.13). npm is required. No external service, API key, login, or database installation is needed.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. The supplied `seed.json` is loaded automatically on the first API request. All nine requests initially have no assignment or reason; reasons are calculated when you run assignment.

Production:

```sh
npm run build
npm start
```

The default database is `data/quickops.sqlite`. Keep the `data` folder to retain your work. `QUICKOPS_DB_PATH` can point to another SQLite file; its parent directory is created automatically. The application binds to the local machine by default.

If Windows blocks port 3000, run the built app on another port:

```sh
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3107
```

Then open http://127.0.0.1:3107.

## Verify

```sh
npm test
npm run typecheck
npm run build
npm run test:smoke
```

The 17 unit/integration tests cover skill mismatch, capacity, ordering, tie-breaking, exact capacity, immutable input, repeat runs, new work, validation, HTTP error formatting, and persistence after closing/reopening SQLite.

The browser smoke test uses a production build on an available local port and a temporary database, without changing the normal application database. It checks live API errors, seeded data, assignments, concurrent reruns, filters, search/empty state, creation, a 390px mobile viewport, browser errors, and persistence after a full server restart. It also generates the screenshots in `docs/`.

The smoke test uses Microsoft Edge when installed at the standard Windows path. On other machines, install Playwright Chromium first:

```sh
npx playwright install chromium
```

## Features

- Queue table with request title/ID, priority, skill, effort, employee, and readable unassigned reasons.
- Priority and assignment filters, plus text search and a clear-filters empty state.
- Request form with client and server validation.
- Run assignment action with a newly assigned count and visible reasons for remaining work.
- Team workload indicators and queue summary counts.
- Loading placeholders, animated counts and capacity bars, action labels, success checks, and notifications with reduced-motion support.
- Responsive layout; the table scrolls horizontally within its panel on narrow screens.

## API

| Method | Route | Behavior |
| --- | --- | --- |
| GET | `/api/queue` | Returns `{ agents, requests }`, including assignment IDs and unassigned reasons. |
| POST | `/api/requests` | Creates a request; returns the created object with HTTP 201. |
| POST | `/api/assign` | Assigns pending work; returns `{ assignedCount, unassignedIds, unassigned }`. |

Create example (`Content-Type: application/json`):

```json
{
  "title": "Fix API response handling",
  "priority": 1,
  "skill": "api",
  "effortPoints": 2
}
```

Titles are trimmed and must contain 3–120 characters. Priority is an integer from 1–3, effort an integer from 1–5, and skill one of `api`, `ui`, `data`, or `security`. Numeric strings are rejected. The server generates a UUID-based ID and UTC creation time. Client-provided IDs, timestamps, assignment fields, and extra properties are ignored.

Malformed JSON and validation failures return HTTP 400; field errors include a `fields` object. Unsupported content types return 415. Unexpected failures return 500 with a generic message and are logged on the server. Unsupported methods are handled by Next.js with 405.

## Design Notes

**Data model.** `agents` stores ID, name, skills (a JSON array), and capacity. `requests` stores request details, an optional agent foreign key, and an optional unassigned reason. A metadata record makes seeding happen once. Database constraints enforce core value ranges and prevent an assigned request from also carrying an unassigned reason. Prepared statements keep values separate from SQL.

**Algorithm.** `lib/assignment.ts` is a pure function. It subtracts existing assignments from each person's capacity, sorts only unassigned requests by priority, creation time, then ID, and processes them in that order. For each request, it filters by skill and capacity. The eligible person with the most remaining capacity wins; because every candidate would receive the same effort, comparing capacity before assignment gives the same ranking as comparing afterward. Ties use ascending agent ID. Skill absence produces `no_matching_skill`; insufficient space produces `no_capacity`. It never moves existing assignments.

**Atomicity and persistence.** The store wraps reading, assignment, and updates in `BEGIN IMMEDIATE` / `COMMIT`. SQLite serializes competing writers, so two assignment operations cannot allocate the same available space simultaneously. On error, the transaction rolls back. WAL mode and a busy timeout support local read/write activity. The operation is synchronous and intentionally small for this dataset.

**Assumptions.** Request IDs use case-sensitive lexical ordering. Priority 1 is highest. All effort counts against capacity permanently because completion/unassignment is outside the brief. A new request remains pending until the action runs. Previously unassigned requests are reconsidered each run. There is no user-facing manual assignment, employee editing, authentication, or automatic polling. The UI reloads data after mutations.

**Tradeoff and next improvement.** This implementation targets a local coordinator and a small queue. A larger system would need pagination, request lifecycle/completion, and versioned schema migrations. The first improvement would be a completion operation that releases capacity, with explicit lifecycle tests.

## Expected seeded outcome

| Request | Result |
| --- | --- |
| R101 | Dev (A2) |
| R102 | Anika (A1) |
| R103 | Mira (A3) |
| R104 | Dev (A2) |
| R105 | `no_matching_skill` |
| R106 | `no_capacity` |
| R107 | Anika (A1) |
| R108 | `no_capacity` |
| R109 | Dev (A2) |

The first run assigns six requests. Anika uses 4/4 points, Dev 5/5, and Mira 2/3. A second run assigns zero and leaves the same state.

## Screenshots

The UI applies the supplied QuickOps Careers dark palette, locally bundled Manrope, semantic tokens, keyboard focus states, and reduced-motion support. See [design-system guidance and QA criteria](docs/design-system.md). The browser suite additionally verifies token contrast, local font loading, keyboard navigation, and narrow-screen overflow; this is targeted coverage, not a full WCAG certification.

![Queue after assignment](docs/queue-desktop.png)

[Initial queue](docs/queue-initial.png) · [Mobile view](docs/queue-mobile.png)

## Project map

- `app/page.tsx` — queue, filters, workload cards, and creation form.
- `app/feedback.tsx` and `app/feedback.css` — motion and notifications adapted from the free transitions-dev recipes.
- `app/api/` — API route handlers.
- `lib/assignment.ts` — deterministic allocation rules.
- `lib/store.ts` — SQLite schema, first-run seed, persistence, and transactions.
- `lib/validation.ts` — request validation.
- `tests/` — automated rule, validation, and persistence tests.
- `scripts/smoke.mjs` — live server/browser checks and screenshots.

## Scope and time

Core functional scope is implemented. Deployment is omitted as optional. The no-AI condition is not met, as disclosed above. This AI-assisted implementation and verification session took approximately 12 minutes; this is not a statement of the candidate's independent time.

Verification completed: all 17 automated tests, TypeScript checking, production build, and the full browser smoke test passed. The screenshots are from the running production build.

Framework references: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation) and [Node.js SQLite documentation](https://nodejs.org/download/release/v22.21.0/docs/api/sqlite.html).
