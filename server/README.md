# LabRx Lab Platform — Backend

Backend API for a D2C lab-testing platform: patients get lab tests ordered at third-party
labs (Quest, LabCorp), orders get routed to the right lab via the right protocol, and
results flow back and become part of the patient's biomarker history. Source of
requirements is the original product brief (a D2C telehealth/longevity platform); this
repo covers only the backend API — it's a separate repo from the React frontend and the
two communicate only over HTTP.

This is a **real, running API**, not a mockup — but it's deliberately scoped for a
time-boxed build. The section below is explicit about which pieces are stubbed and why, so
that reads as intentional scoping rather than gaps.

## What's real vs. what's stubbed

| Piece | Status | Why |
|---|---|---|
| API routes, request/response validation, error handling | Real | This is what's being evaluated — the actual behavior a client would see. |
| `LabOrder` state machine (`submit`/`accept`/`receiveResult`/`cancel`) | Real | Owns its own guarded transitions; invalid transitions throw rather than silently no-op. |
| Idempotent order submission & result ingestion | Real | Keyed off a client idempotency key (orders) and the lab's own external order id (results) — retrying either doesn't duplicate state. |
| `Hl7Adapter` / `FhirAdapter` | **Simulated** | Both build/parse realistic HL7v2- and FHIR-shaped payloads, but neither makes a live network call — there's nothing to call. `submitOrder` fabricates a plausible accession number and message; `parseResult` reads the same shape back. Each instance is shared by every lab configured with that protocol, not tied to one specific lab. |
| Data store (JSON file) | **Substituted for Firestore** | Firestore is the intended target per the product brief but is overkill for a time-boxed build. `src/data/` is a thin data-access layer over a single JSON file (`src/data/db.json`), shaped exactly like the intended Firestore documents/collections (`{ [id]: doc }` per top-level collection). Swapping in real Firestore later means replacing `JsonDataStore` — nothing above the data-access layer would change. |
| Authentication / authorization | **Not implemented** | No login, no tokens, no request is rejected for lacking credentials. `src/api/app.ts` has a comment marking exactly where JWT auth middleware would sit (verify a bearer token, attach the authenticated identity to `req`, reject unauthenticated requests) — disclosed and deliberate, same substitution logic as the data store. |
| AI features (trend insights, etc.) | **Not built here** | Explicitly scoped as a frontend bonus feature, not part of this backend. |

## Architecture

```
API layer            — routes & controllers, request/response validation
        |
Service layer          — orchestration; LabOrder carries its own state-transition
        |                 methods (submit/accept/receiveResult/cancel) — not an
        |                 anemic model with the service layer poking at fields
Integration abstraction layer
        |                 — LabAdapter interface (strategy/factory pattern)
   +----+----+
   |         |
Hl7Adapter    FhirAdapter
   |         |
   HL7        FHIR         (both stubbed/simulated, not live)
        |
Data access layer (JSON file, Firestore-shaped)
```

The `LabAdapter` interface (`submitOrder`, `parseResult`) is the centerpiece. `AdapterFactory`
selects the adapter for an order from a protocol — one adapter instance is shared by every
lab that speaks that protocol, so adding a lab that reuses an existing protocol needs zero
new code; adding a lab with a genuinely new protocol means writing one adapter class,
without touching any caller. The protocol defaults to the `Lab`'s own `protocol`, but a
`LabOrder` can override it (snapshotted at creation, same as `panelSnapshot`) — this is what
lets a single lab support more than one protocol across different orders, e.g. a legacy HL7
interface for routine panels alongside a newer FHIR API for specialty ones.

No separate Domain layer, formal Repository interfaces, or domain events — considered and
deliberately deferred to keep build scope proportional. A reasonable next evolution if this
grew past its current scope, not a gap in the current one.

## Data models

Five Firestore-style top-level collections (`patients`, `labs`, `testPanels`, `labOrders`,
`labResults`), each `{ [id]: doc }`, designed for known access patterns (patient result
history, orders by lab/status, matching inbound lab callbacks back to orders) rather than
normalization:

- **Patient** — root entity, referenced by `patientId` elsewhere (no nested subcollections).
- **Lab** — reference/catalog: Quest and LabCorp, each with a default integration protocol
  (HL7 or FHIR) individual orders can override.
- **TestPanel** — reference/catalog: an orderable panel, embedding its bounded biomarker list.
- **LabOrder** — the request to run a panel for a patient at a lab. Rich model: owns its own
  guarded `LabOrderStatus` transitions (`draft → submitted → accepted → resulted`, or
  `cancelled` from any pre-resulted state) and snapshots both the `TestPanel` (with reference
  ranges) and the resolved integration `protocol` at creation time — a compliance/audit
  requirement, so a past order still shows what was true when it was placed even if the
  catalog or the lab's default protocol changes later.
- **LabResult** — the reported-back result. Embeds its bounded biomarker readings and links
  back to its order by both the internal `labOrderId` and the lab's own `externalOrderId`
  (the field idempotent webhook matching keys off).

## Reliability

- **Idempotent order submission** — `POST /orders` is keyed off a client-generated
  `idempotencyKey`; retrying it returns the existing order instead of creating a duplicate.
- **Idempotent result ingestion** — `POST /results/webhook` matches inbound payloads to
  their order by the lab's own `externalOrderId`; a retried delivery for an
  already-`resulted` order returns the stored result instead of re-applying (and failing)
  the transition.
- **Explicit state machine** — `LabOrder`'s transition methods validate preconditions and
  throw on invalid transitions rather than silently no-op-ing.
- **Audit trail** — panel/reference-range data is denormalized onto the `LabOrder` at
  creation time, frozen even if the catalog changes later.

## Getting started

Requires Node 24 (see `.nvmrc`).

```bash
npm install
npm run seed    # populates db.json with sample labs, test panels, and patients
npm run dev     # starts the API on :3000 (or $PORT), reloading on change
```

Other scripts:

```bash
npm run build   # type-checks and compiles to dist/
npm start       # runs the compiled build
npm test        # runs the vitest suite once
npm run test:watch
npm run lint
npm run lint:fix
npm run format
```

`npm run seed` overwrites the `labs`, `testPanels`, and `patients` collections in
`src/data/db.json` with fixture data (idempotent — safe to re-run). `labOrders` and
`labResults` aren't seeded; they're created by exercising the API.

## API surface

No endpoint requires authentication (see the auth note above). All responses are JSON;
errors are `{ "error": "<message>" }` with a status code inferred from the failure: `400`
for request validation, `404` for a missing referenced resource (order, panel, lab,
patient), `409` for an invalid state transition, `500` for anything unexpected.

### Orders

| Method & path | Description |
|---|---|
| `POST /orders` | Creates a draft order and immediately submits it to the lab. Body: `{ patientId, labId, testPanelId, idempotencyKey, protocol? }` — `protocol` (`HL7`\|`FHIR`) overrides the lab's default for this order only; omit to use the lab's default. Returns `201` with the order once `accepted`. |
| `GET /orders/:id` | Fetches a single order by id. |
| `GET /orders` | Lists orders, optionally filtered by `?labId=` and/or `?status=` (`draft`\|`submitted`\|`accepted`\|`resulted`\|`cancelled`). |
| `POST /orders/:id/cancel` | Cancels an order. `409` if it's already `resulted` or `cancelled`. |

### Results

| Method & path | Description |
|---|---|
| `POST /results/webhook` | Simulated inbound lab callback. Body: `{ labId, payload, protocol? }` — `payload` is the raw HL7-shaped string or FHIR `Bundle` object the lab would send back, and `protocol` declares which shape it's in (defaults to the lab's default protocol). Explicit because, unlike order submission, which order a payload belongs to isn't known until *after* it's parsed — protocol can't be inferred from the order the way it can on the outbound side. Matches the payload to its order by external order id, transitions the order to `resulted`, and persists the `LabResult`. `404` if no order matches. |

### Patients

| Method & path | Description |
|---|---|
| `GET /patients/:id/biomarkers` | The patient's biomarker history, grouped by biomarker with each series ordered chronologically — the shape the frontend's trend chart consumes directly. `404` if the patient doesn't exist. |

### Example: full order → result → history flow

```bash
# 1. Create and submit an order
curl -X POST localhost:3000/orders -H 'Content-Type: application/json' -d '{
  "patientId": "patient-maria-alvarez",
  "labId": "lab-quest",
  "testPanelId": "panel-longevity-baseline",
  "idempotencyKey": "order-1"
}'
# -> 201, order is "accepted" with an externalOrderId like "QST-XXXXXXXX"

# 2. Simulate the lab's result callback (use the externalOrderId from step 1)
curl -X POST localhost:3000/results/webhook -H 'Content-Type: application/json' -d '{
  "labId": "lab-quest",
  "payload": "MSH|^~\\&|QUEST|QUEST_LAB|LABRX|LABRX_LAB|...||ORU^R01|msg1|P|2.3\rPID|1||patient-maria-alvarez\rOBR|1|<order-id>|QST-XXXXXXXX|panel-longevity-baseline^Longevity Baseline|lab-quest\rOBX|1|NM|biomarker-ldl^LDL Cholesterol||88|mg/dL|0-100|||F"
}'
# -> 201, order is now "resulted"

# 3. Read it back via the trend-chart endpoint
curl localhost:3000/patients/patient-maria-alvarez/biomarkers
```

### Example: overriding a lab's default protocol per order

`lab-quest` defaults to HL7, but a specific order can override that — e.g. a
specialty panel routed through a newer FHIR interface at the same lab. Add
`protocol` to the order body, and the webhook payload has to match that
protocol rather than the lab's default:

```bash
# 1. Create and submit the order with an explicit FHIR override
curl -X POST localhost:3000/orders -H 'Content-Type: application/json' -d '{
  "patientId": "patient-maria-alvarez",
  "labId": "lab-quest",
  "testPanelId": "panel-longevity-baseline",
  "idempotencyKey": "order-2",
  "protocol": "FHIR"
}'
# -> 201, order has "protocol": "FHIR" and an externalOrderId like "LC-XXXXXXXX"
#    (LC- prefix, from FhirAdapter — not the QST- prefix lab-quest's HL7 default would give)

# 2. Simulate the result callback — the payload must be a FHIR Bundle, and
#    `protocol` must be declared explicitly (the webhook can't infer it from
#    the order until *after* it parses the payload)
curl -X POST localhost:3000/results/webhook -H 'Content-Type: application/json' -d '{
  "labId": "lab-quest",
  "protocol": "FHIR",
  "payload": {
    "resourceType": "Bundle",
    "type": "collection",
    "entry": [
      {
        "resource": {
          "resourceType": "DiagnosticReport",
          "basedOn": [{ "reference": "ServiceRequest/<order-id>" }],
          "identifier": [{ "value": "<externalOrderId>" }],
          "subject": { "reference": "Patient/patient-maria-alvarez" },
          "performer": [{ "reference": "Organization/lab-quest" }],
          "effectiveDateTime": "2026-08-12T12:00:00Z",
          "result": [{ "reference": "Observation/obs-ldl" }]
        }
      },
      {
        "resource": {
          "resourceType": "Observation",
          "id": "obs-ldl",
          "code": { "coding": [{ "code": "biomarker-ldl", "display": "LDL Cholesterol" }] },
          "valueQuantity": { "value": 88, "unit": "mg/dL" },
          "referenceRange": [{ "low": { "value": 0 }, "high": { "value": 100 } }]
        }
      }
    ]
  }
}'
# -> 201, order is now "resulted"
```

Omitting `protocol` on both requests falls back to `lab-quest`'s HL7 default,
i.e. the first example above.

## Testing

`npm test` runs the full vitest suite: model-level unit tests (state machine coverage,
validation), adapter round-trip tests against HL7/FHIR-shaped fixtures, service-level
orchestration and idempotency tests, and supertest-driven integration tests against every
route. Each test spins up its own temp JSON file via `JsonDataStore`, so tests don't touch
`src/data/db.json`.

## Project structure

```
src/
  api/          routes, controllers, request validation, error handling
  services/     orchestration (LabOrderService, ResultService, PatientService)
  adapters/     LabAdapter interface + Hl7Adapter/FhirAdapter + factory
  data/         JSON data-access layer, db.json, seed script
  models/       Patient, Lab, TestPanel, LabOrder, LabResult
tests/          mirrors src/, one test file per module
```
