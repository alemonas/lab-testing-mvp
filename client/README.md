# Lab Testing Platform — Patient Dashboard

React + TypeScript app centered on a patient dashboard — recent lab results, a biomarker
trend chart, and a bonus AI-generated (non-diagnostic) suggestion — plus a fake-login home
screen and an account settings screen. Built for Part 3 of the take-home brief — see
[CLAUDE.md](./CLAUDE.md) for the full scope, data-shape contract, and design decisions
behind this build.

This is a separate deployable from [../server](../server) (a Node/Express API for the same
platform), living in the same repo. The dashboard and settings screens fetch over HTTP
against that server by default (see "Mock data, shaped for the real API" below).

Organized as a small modular monolith: each screen area is a self-contained module under
`src/modules/`, with `eslint-plugin-boundaries` enforcing that modules can't import each
other's runtime code (only types) — see "Project structure" below.

## Getting started

Requires Node 24 (see `.nvmrc`).

```bash
npm install
npm run dev     # starts the dev server, defaults to http://localhost:5173
```

Other scripts:

```bash
npm run build       # type-checks and builds to dist/
npm run preview     # serves the production build locally
npm test             # runs the vitest suite once
npm run test:watch
npm run lint
npm run lint:fix
npm run format
```

## Mock data, shaped for the real API

Per the brief, every module's data is mockable — each screen's own default (used by its
tests and by `npm run dev` if you render a screen standalone) is a `mock*Api` reading from
a local fixture, shaped using the **exact same TypeScript shape** app/server's
`GET /patients/:id/biomarkers` and `GET /patients/:id` actually return (see
[src/modules/patient-dashboard/domain/patient-dashboard.types.ts](./src/modules/patient-dashboard/domain/patient-dashboard.types.ts)),
built from the backend's already-seeded `patient-maria-alvarez` patient and biomarker set
([src/modules/patient-dashboard/api/patient-dashboard.mock-data.ts](./src/modules/patient-dashboard/api/patient-dashboard.mock-data.ts)).

The running app (`src/main.tsx`) wires the real `http*Api` implementations instead, so
`npm run dev` talks to `app/server` at `VITE_API_URL` (see `.env`) — start the server too
(`cd ../server && npm run seed && npm run dev`) or the dashboard/settings screens will show
their calm, patient-facing error state.

All data access goes through a small port-per-module interface (`PatientApi` in
`patient-dashboard`, `UserSettingsApi` in `user-settings`), each with a `mock*Api` and
`http*Api` implementation. Swapping which one a screen is given — done today in
`src/main.tsx` and in each screen's own default parameter — is the entire seam; nothing
else in the module changes.

## Project structure

Modular monolith: each screen area is a self-contained module, a `shared` platform layer
for genuinely generic code, and an unclassified composition root (`app/`) that wires them
together. `eslint-plugin-boundaries` enforces the dependency rules below via `npm run
lint` — see [CLAUDE.md](./CLAUDE.md#project-structure) for the full rationale.

```
src/
  main.tsx                 bootstrap only

  app/                      COMPOSITION ROOT — not a boundaries element, may import any module
    router/                 app-router.tsx — "/", "/dashboard", "/settings"
    shell/                  app-shell.tsx, top-nav.tsx, compliance-footer.tsx — persistent chrome

  shared/                   PLATFORM — generic code only
    api/client.ts           the shared fetchJson-style apiGet()
    lib/format-date.ts
    config.ts                ACTIVE_PATIENT_ID (used by 2+ modules)

  modules/
    authentication/          PLATFORM module — fake login, no real credential check
      api/, providers/ (AuthProvider, useAuth), screens/

    patient-dashboard/       FEATURE module
      domain/                 types (Patient, BiomarkerHistoryEntry, RecentResult, AiSuggestion, ...)
      api/                    PatientApi port + mock/http implementations
      lib/                    recent-results.ts, ai-suggestion.ts — pure derivation logic
      hooks/                  use-patient-dashboard.ts
      features/               trend-chart/, recent-results/, ai-suggestion/
      components/             patient-header.tsx, patient-dashboard-skeleton.tsx, patient-dashboard-error.tsx
      screens/                patient-dashboard.index.tsx

    user-settings/            FEATURE module
      domain/                  AccountInfo (= Patient, imported by type only)
      api/                     UserSettingsApi + mock/http implementations
      screens/                 user-settings.index.tsx
```

**Dependency rules (enforced by lint, not just convention):** type-only imports are
allowed across modules; a feature module's runtime imports may only reach its own files or
`shared`/`authentication`; `shared`/`authentication` can't import feature-module runtime;
`app/` may import anything. `user-settings` needing the same `Patient` shape
`patient-dashboard` fetches is handled by a type-only import plus its own ~10-line fetch —
not by importing `patient-dashboard`'s API, which the rule forbids.

## Testing

`npm test` runs vitest: unit tests for the pure derivation logic in
`src/modules/patient-dashboard/lib/` (the in-range/above/below-range status and "Improved"
labeling, and the rule-based AI summary generator), the http API adapters, and a smoke test
per screen (login, dashboard, settings) through its loading → ready transition with mock
data.

## Design notes

Visual structure and colors come from a provided mockup, extended with the healthcare-grade
chrome (top nav, compliance footer, undismissable AI disclaimer, PHI-handling practices)
described in [CLAUDE.md](./CLAUDE.md#healthcare-software-feel--not-a-generic-dashboard).
