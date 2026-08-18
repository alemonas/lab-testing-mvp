# Lab Testing Platform — Patient Dashboard (React + TypeScript)

## What this project is

Patient-facing app for the lab testing platform, centered on a patient's recent lab
results, a biomarker trend chart, and a bonus AI-generated (non-diagnostic) suggestion.
Source of requirements is the original PDF challenge brief, Part 3. This lives in the same
git repo as [app/server](../server) but is a separate deployable — the two communicate only
over HTTP (see "Data source" below).

Beyond the brief's core dashboard, the app also has a fake-login home screen and an
account settings screen, with a small top nav between them — added to give the modular
monolith described in "Project structure" a second and third bounded context to actually
enforce boundaries between, not just one module in an empty room.

Prefer fewer, well-understood patterns over more, harder-to-defend ones. If a pattern can't
be explained clearly in one or two sentences, simplify it.

## Scope, per the PDF brief

> Build a simple React or React Native dashboard that displays a patient's recent lab
> results, shows a trend chart for at least one biomarker over time (mock out fake data),
> and — bonus — includes an AI-based suggestion about potential treatment options, with a
> clear disclaimer that it is not a medical device and is AI generated.

- Mocked data is **explicitly allowed and expected** by the brief — this is not a
  corner cut.
- The AI suggestion is a **bonus**, and per [app/server/CLAUDE.md](../server/CLAUDE.md) it
  was deliberately scoped to live here, not in the backend.

## Tech stack

- React + TypeScript, built with Vite
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Recharts for the trend chart
- Vitest + React Testing Library for tests, mirroring the server's Vitest usage

## Data source: mock fixtures, shaped for the real API the app actually calls

The backend already exposes `GET /patients/:id/biomarkers`, purpose-built for a trend
chart (see [patientService.ts](../server/src/services/patientService.ts)). This project's
mock fixtures use **the exact same TypeScript shape** rather than inventing their own, so
the running app's swap to the real endpoint (already done in `src/main.tsx` — see below) was
a same-interface implementation swap, not a rewrite:

```ts
interface ReferenceRange {
  low: number;
  high: number;
}

interface BiomarkerHistoryPoint {
  labResultId: string;
  value: number;
  unit: string;
  referenceRange: ReferenceRange;
  reportedAt: string; // ISO 8601
}

interface BiomarkerHistoryEntry {
  biomarkerId: string;
  name: string;
  points: BiomarkerHistoryPoint[]; // chronological, oldest first
}
```

`Patient` mirrors [patient.ts](../server/src/models/patient.ts): `{ id, firstName,
lastName, dateOfBirth, email, phone? }`.

All data access goes through a `PatientApi` interface
(`src/modules/patient-dashboard/api/patient-dashboard.api.ts`), with two implementations:
`mockPatientApi` (reading from `patient-dashboard.mock-data.ts` with simulated network
latency — each screen's own default, and what tests use) and `httpPatientApi` (hitting
`app/server` at `VITE_API_URL`, via the shared `apiGet` client in `src/shared/api/client.ts`
— what `src/main.tsx` actually wires up the running app with). `user-settings` follows the
same port-per-module pattern with its own `UserSettingsApi` / `mockUserSettingsApi` /
`httpUserSettingsApi`, fetching the same `GET /patients/:id` endpoint independently rather
than importing `patient-dashboard`'s API — see "Architecture: modular monolith" below.

### What's real vs. mocked here

| Piece                                                            | Status                           | Why                                                                                                                                                                                                                                                                     |
| ---------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component structure, layout, state handling (loading/error/data) | Real                             | This is what's being evaluated.                                                                                                                                                                                                                                         |
| `BiomarkerHistoryEntry[]` data shape                             | Real                             | Copied field-for-field from the backend's actual response type.                                                                                                                                                                                                         |
| The data itself (patient + biomarker readings)                   | **Mocked**                       | Per the brief. Uses the backend's already-seeded `patient-maria-alvarez` and `panel-longevity-baseline` biomarker set (see [seed.ts](../server/src/data/seed.ts)) so the mock lines up with real seeded data — pointing at the live endpoint later needs no ID changes. |
| "Recent results" (latest value per biomarker)                    | **Derived, not a real endpoint** | The backend has no dedicated endpoint for this — a real frontend would derive it client-side from `BiomarkerHistoryEntry[]` exactly as this one does (`src/modules/patient-dashboard/lib/recent-results.ts`). Not a mocking shortcut.                                                              |
| AI suggestion                                                    | **Mocked / rule-based**          | A local, deterministic function (`src/modules/patient-dashboard/lib/ai-suggestion.ts`) inspecting the derived recent-results — not a live LLM call. Explicitly a bonus feature per the brief; disclosed here the same way the backend discloses its own stubs.                                     |
| Auth / session                                                   | **Fake, not real auth**          | Login (`src/modules/authentication`) is a single button — no credentials, no token, no server call, session held in memory only. There's no route guard: `/dashboard` and `/settings` render regardless of login state. It's a UX step dressed as auth, not access control — same disclosure logic as the backend's no-auth stub.                                                                                                                   |

## Design source

Visual structure and design tokens come from a provided static mockup
(`patient-dashboard-mockup.html`, not part of this repo) — muted clinical palette, card-based
layout, chart with a biomarker selector, status badges that always pair an icon with a text
label.

**Tailwind theme tokens** (from the mockup):

| Token             | Value     | Use                                      |
| ----------------- | --------- | ---------------------------------------- |
| `bg`              | `#fafaf8` | page background                          |
| `card`            | `#fff`    | card background                          |
| `border`          | `#e5e3dc` | card/divider borders                     |
| `text`            | `#1a1a1a` | primary text                             |
| `muted`           | `#6b6a63` | secondary text                           |
| `muted-2`         | `#9a988e` | tertiary text (axis labels, timestamps)  |
| `accent`          | `#1D9E75` | chart line, in-progress/positive accents |
| `accent-dark`     | `#0F6E56` | latest data point, "good" status text    |
| `chip`            | `#f1efe8` | result-card background                   |
| `disclaimer-bg`   | `#faeeda` | AI disclaimer strip background           |
| `disclaimer-text` | `#633806` | AI disclaimer strip text                 |
| `select-border`   | `#d3d1c7` | form control borders                     |

## Healthcare-software feel — not a generic dashboard

This should read as HIPAA-conscious clinical software, not a generic SaaS analytics UI. The
mockup's muted palette and text-paired status labels are a good foundation, but the
surrounding product chrome and a few handling practices are what actually sell "patient
portal" over "dashboard demo":

- **App chrome**: a top bar with the platform wordmark, a "Patient Portal" label, and a
  small lock/shield glyph — signals a secured clinical record view. Not present in the raw
  mockup, added here deliberately.
- **Status is never color-only**: every status badge pairs an icon/arrow with a text label.
  Carried through every status surface, including loading/empty/error states.
- **Restrained, clinical visual language**: muted palette only; no bright/playful colors, no
  decorative illustrations, no gamification (badges, streaks, celebratory motion) —
  including in loading/empty/error states, which stay calm and text-forward.
- **AI content is visually bounded and undismissable**: the AI suggestion card's disclaimer
  is a persistent, high-contrast strip attached to the card — never a tooltip or one-time
  toast. It must be visible any time the suggestion is, per the brief's own requirement.
- **Footer compliance strip**: a small, sober line ("For the identified patient only.
  Contact your care team if you believe you've reached this page in error.") — a standard
  patient-portal convention that reinforces the access-controlled feel even though real
  auth is out of scope here.
- **PHI handling hygiene**, even with mocked/no-auth data: patient identity is never placed
  in the URL (no `?patientId=` query string — kept as an app-level constant instead), never
  written to `localStorage`/`sessionStorage`, and never passed through `console.log`.
  Deliberate practice, not an accident — the presentation story is "designed to sit behind
  real auth," not "we forgot auth."
- **Accessibility as a compliance-adjacent concern**: sufficient text/background contrast,
  real `<label>`s on the biomarker selector, semantic headings, status conveyed via text as
  noted above. Patient-facing health software carries real accessibility expectations, not
  just aesthetic ones.

## Scope decisions (recorded, not implicit)

- **Single patient, no selector.** Matches the mockup; keeps build effort on chart/results/AI
  polish rather than multi-patient plumbing.
- **Single-biomarker dropdown chart**, not a small-multiples grid. Matches the mockup.
- **Mock identity = backend-seeded `patient-maria-alvarez`**, not an invented identity —
  so the mock data is drop-in compatible with the real endpoint.

## Non-goals (deliberately deferred, not gaps)

- Multi-patient selector / patient list
- Small-multiples (all-biomarkers-at-once) chart view
- A real LLM call for the AI suggestion
- Real authentication, session timeout, or route guarding (the fake login and the lack of
  a route guard are both deliberate — see the "Auth / session" table row above)

## Architecture: modular monolith

Each screen area (patient-dashboard, user-settings, authentication) is a self-contained
module under `src/modules/`, plus a `shared` platform layer for genuinely generic code and
an unclassified composition root (`src/app/`) that wires modules into routes and chrome.
`eslint-plugin-boundaries` enforces this at lint time, not just by convention:

- Type-only imports are allowed across modules — the shared kernel (data shapes, not
  implementations).
- A feature module's runtime imports may reach only its own files, `shared`, and
  `authentication` (platform). Never another feature module's runtime.
- `shared` and `authentication` may only import other platform code — never a feature
  module's runtime.
- `src/app/**` and `src/main.tsx` are deliberately left unregistered as boundaries
  elements, so the composition root can import any module freely — that's its job.

The one place this actually bites today: `user-settings` needs the same `Patient` shape
`patient-dashboard` already fetches. It gets the **type** via a type-only import from
`patient-dashboard`'s domain module, but owns its **own** ~10-line fetch of
`GET /patients/:id` (`user-settings.api.ts`) rather than importing `patient-dashboard`'s
`PatientApi` at runtime, which the boundaries rule forbids. That's a deliberate, small
duplication, not an oversight — see the DRY rationale in the pasted architecture spec this
was migrated from: two modules needing the same reference data for different reasons don't
have to share the fetch function, only the type. Extracting `PatientApi` to `shared` would
be wrong instead — it isn't domain-agnostic, it's this app's core entity.

No `shared/ui` component library exists yet — nothing is duplicated across 2+ modules that
would justify one. Today's Tailwind-inline styling stays as-is until a second module
actually needs the same primitive; see the pasted spec's "wrong fixes" list (don't move a
feature widget into `shared` just to reuse it once).

## Project structure

```
src/
  main.tsx                  bootstrap only

  app/                       COMPOSITION ROOT — not a boundaries element, may import any module
    router/app-router.tsx     "/", "/dashboard", "/settings"
    shell/                    app-shell.tsx, top-nav.tsx, compliance-footer.tsx — persistent chrome

  shared/                    PLATFORM — generic code only
    api/client.ts             the shared apiGet() fetch wrapper
    lib/format-date.ts
    config.ts                  ACTIVE_PATIENT_ID (used by 2+ modules)

  modules/
    authentication/           PLATFORM module — fake login, no real credential check
      api/authentication.api.ts        login(): Promise<void>
      providers/                        auth-context.ts, auth-provider.tsx, use-auth.ts
      screens/authentication.login.tsx  "/" — single button, no fields

    patient-dashboard/        FEATURE module (the brief's core dashboard)
      domain/patient-dashboard.types.ts  Patient, BiomarkerHistoryEntry, RecentResult, AiSuggestion, ...
      api/                                PatientApi port + mock/http implementations
      lib/                                recent-results.ts, ai-suggestion.ts — pure derivation logic
      hooks/use-patient-dashboard.ts
      features/                           trend-chart/, recent-results/, ai-suggestion/
      components/                         patient-header.tsx, patient-dashboard-skeleton.tsx, patient-dashboard-error.tsx
      screens/patient-dashboard.index.tsx "/dashboard"

    user-settings/             FEATURE module
      domain/user-settings.types.ts       AccountInfo (= Patient, type-only import)
      api/user-settings.api.ts            UserSettingsApi + mock/http implementations
      screens/user-settings.index.tsx     "/settings" — read-only account info
```

## Working style for this session

- Go step by step: one build step at a time, reviewed before moving to the next.
- Commits happen only when explicitly requested, one per reviewed step — not batched.
- Every non-trivial design choice should be explainable in a sentence or two to both a
  non-technical stakeholder and a technical one.
