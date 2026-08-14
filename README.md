# LabRx Lab Testing Platform

A D2C lab-testing platform take-home build: patients get lab tests ordered at third-party
labs (Quest, LabCorp), orders get routed to the right lab via the right protocol, and
results flow back into the patient's biomarker history.

This repo holds two independently deployable projects that communicate only over HTTP:

| Project | What it is | Docs |
|---|---|---|
| [server](./server) | Node/Express + TypeScript backend API — orders, lab routing (HL7/FHIR-simulated), results ingestion, patient biomarker history | [server/README.md](./server/README.md) |
| [client](./client) | React + TypeScript patient dashboard — recent lab results, a biomarker trend chart, and a rule-based AI suggestion (bonus) | [client/README.md](./client/README.md) |

Today the client uses mock data shaped identically to the server's real API response
(`GET /patients/:id/biomarkers`); they aren't wired together yet.

## Getting started

Each project has its own dependencies and dev server. Requires Node 24 (see each
project's `.nvmrc`).

```bash
# backend — http://localhost:3000
cd server
npm install
npm run seed
npm run dev
```

```bash
# frontend — http://localhost:5173
cd client
npm install
npm run dev
```

See each project's README for the full script list, API surface, architecture, and a
breakdown of what's real vs. deliberately stubbed for this time-boxed build.
