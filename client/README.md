# Lab Testing Platform — Patient Dashboard

React + TypeScript dashboard showing a patient's recent lab results, a biomarker trend
chart, and a bonus AI-generated (non-diagnostic) suggestion. Built for Part 3 of the
take-home brief — see [CLAUDE.md](./CLAUDE.md) for the full scope, data-shape contract, and
design decisions behind this build.

This is a separate deployable from [../server](../server) (a Node/Express API for the same
platform), living in the same repo. They don't talk to each other yet — see "Mock data,
shaped for the real API" below.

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

There's no live backend wired up here — per the brief, biomarker data is mocked. But it's
mocked using the **exact same TypeScript shape** app/server's `GET /patients/:id/biomarkers`
actually returns (see [src/api/types.ts](./src/api/types.ts)), and uses the backend's
already-seeded `patient-maria-alvarez` patient and biomarker set
([src/api/mockData.ts](./src/api/mockData.ts)).

All data access goes through a `PatientApi` interface
([src/api/patientApi.ts](./src/api/patientApi.ts)). Today there's one implementation,
`mockPatientApi`. Pointing this dashboard at the real backend later means writing a second
implementation (`httpPatientApi`, fetching against the server) and swapping which one
`usePatientDashboard` is given — nothing else in the app changes.

## Project structure

```
src/
  api/          types.ts (shared shapes), mockData.ts (fixtures), patientApi.ts (interface + mock impl)
  lib/          recentResults.ts, aiSuggestion.ts — pure, unit-tested derivation logic
  hooks/        usePatientDashboard.ts — loading/error/data state
  components/   TopNav, PatientHeader, TrendChart, RecentResultsGrid, ResultCard,
                AiSuggestionCard, ComplianceFooter, DashboardStates
  config.ts      app-level active-patient constant (kept out of the URL — see CLAUDE.md)
```

## Testing

`npm test` runs vitest: unit tests for the pure derivation logic in `src/lib/` (the
in-range/above/below-range status and "Improved" labeling, and the rule-based AI summary
generator), plus a smoke test rendering the full `App` through its loading → ready
transition with the mock data.

## Design notes

Visual structure and colors come from a provided mockup, extended with the healthcare-grade
chrome (top nav, compliance footer, undismissable AI disclaimer, PHI-handling practices)
described in [CLAUDE.md](./CLAUDE.md#healthcare-software-feel--not-a-generic-dashboard).
