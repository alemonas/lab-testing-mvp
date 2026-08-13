# Lab Testing Platform — Patient Dashboard (React + TypeScript)

## What this project is

Patient-facing dashboard for the lab testing platform: a patient's recent lab
results, a biomarker trend chart, and a bonus AI-generated (non-diagnostic) suggestion.
Source of requirements is the original PDF challenge brief, Part 3. This lives in the same
git repo as [app/server](../server) but is a separate deployable — the two communicate only
over HTTP (today: not at all, see "Data source" below).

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

## Data source: mocked today, shaped for the real API tomorrow

The backend already exposes `GET /patients/:id/biomarkers`, purpose-built for a trend
chart (see [patientService.ts](../server/src/services/patientService.ts)). This project
mocks that response **using the exact same TypeScript shape** rather than inventing its own,
so pointing the dashboard at the real endpoint later is a one-file swap in `src/api/`, not a
rewrite:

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

All data access goes through a `PatientApi` interface (`src/api/patientApi.ts`) with one
implementation today — `mockPatientApi`, reading from `src/api/mockData.ts` with simulated
network latency. A future `httpPatientApi` implementing the same interface against
`localhost:3000` is the entire migration; nothing above the interface would change.

### What's real vs. mocked here

| Piece                                                            | Status                           | Why                                                                                                                                                                                                                                                                     |
| ---------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component structure, layout, state handling (loading/error/data) | Real                             | This is what's being evaluated.                                                                                                                                                                                                                                         |
| `BiomarkerHistoryEntry[]` data shape                             | Real                             | Copied field-for-field from the backend's actual response type.                                                                                                                                                                                                         |
| The data itself (patient + biomarker readings)                   | **Mocked**                       | Per the brief. Uses the backend's already-seeded `patient-maria-alvarez` and `panel-longevity-baseline` biomarker set (see [seed.ts](../server/src/data/seed.ts)) so the mock lines up with real seeded data — pointing at the live endpoint later needs no ID changes. |
| "Recent results" (latest value per biomarker)                    | **Derived, not a real endpoint** | The backend has no dedicated endpoint for this — a real frontend would derive it client-side from `BiomarkerHistoryEntry[]` exactly as this one does (`src/lib/recentResults.ts`). Not a mocking shortcut.                                                              |
| AI suggestion                                                    | **Mocked / rule-based**          | A local, deterministic function (`src/lib/aiSuggestion.ts`) inspecting the derived recent-results — not a live LLM call. Explicitly a bonus feature per the brief; disclosed here the same way the backend discloses its own stubs.                                     |
| Auth / session                                                   | **Not implemented**              | No login, no token. The UI is designed as if it will sit behind one — see "PHI handling" below — same disclosure logic as the backend's no-auth stub.                                                                                                                   |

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
- Real authentication, session timeout, or route guarding
- Wiring to the live backend (the `httpPatientApi` swap is a documented next step, not part
  of this build)

## Project structure

```
src/
  api/          types.ts (shared shapes), mockData.ts (fixtures), patientApi.ts (interface + mock impl)
  lib/          recentResults.ts, aiSuggestion.ts — pure, unit-tested derivation logic
  hooks/        usePatientDashboard.ts — loading/error/data state
  components/   AppShell/TopNav, PatientHeader, TrendChart, RecentResultsGrid, ResultCard,
                AiSuggestionCard, ComplianceFooter
```

## Working style for this session

- Go step by step: one build step at a time, reviewed before moving to the next.
- Commits happen only when explicitly requested, one per reviewed step — not batched.
- Every non-trivial design choice should be explainable in a sentence or two to both a
  non-technical stakeholder and a technical one.
