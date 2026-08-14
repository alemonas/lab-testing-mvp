# ReadyRx Lab Platform — Backend (Node.js + TypeScript)

## What this project is

Backend for a healthcare lab testing platform: patients get lab tests ordered at
third-party labs (Quest, LabCorp), those orders get routed to the right lab via the right
protocol, and results flow back and become part of the patient's biomarker history. Source
of truth for requirements is the original PDF challenge brief. This is a **separate repo**
from the React frontend; they communicate only over HTTP.

Prefer fewer, well-understood patterns over more, harder-to-defend ones. If a pattern
can't be explained clearly in one or two sentences, simplify it.

## Scope, per the PDF brief (read before adding anything)

The PDF itself grants the scoping used here — this isn't an arbitrary cut:

- Backend API: *"focus on API design, structure, and endpoint stubbing (not full
  implementation)"* — routes and service logic should be real; actual outbound calls to
  Quest/LabCorp are simulated/stubbed, not live network calls.
- Database: Firestore is the *preferred* stack, not mandatory. This project uses a **JSON
  file shaped exactly like the intended Firestore documents** as a deliberate, disclosed
  time-boxed substitution. Data access should go through a thin data-access layer so
  swapping in real Firestore later only touches that layer.
- AI feature: explicitly a **bonus** and lives in the frontend, not this repo. Nothing to
  build here.
- Data models: "at minimum" Patients, Labs, Lab Tests/kits, Biomarkers, Lab Orders,
  Results — build all of them, but give deep design attention (rich behavior, business
  logic, presentation-ready explanation) to **LabOrder, LabResult, and Patient**. Lab and
  TestPanel (which embeds biomarkers) are lighter reference/catalog models.

Goal: a real, running API — not a mockup — that is honest in its README about exactly
which pieces are stubbed and why.

## Tech stack

- Node.js + TypeScript, Express (or similar minimal framework)
- JSON file as the data store, accessed through a data-access layer that mirrors Firestore
  document/collection shapes (so swapping in real Firestore later is a low-diff change)
- No live external calls to Quest/LabCorp — adapters simulate realistic HL7/FHIR-shaped
  request/response payloads

## Data models

Five collections, NoSQL/Firestore-style (query-first design, not normalized):

- **Patient** (core, light-to-moderate depth) — root entity referenced by ID elsewhere
- **Lab** (light reference data) — Quest and LabCorp, holds integration config (HL7 vs FHIR)
- **TestPanel** (light reference data) — embeds its bounded biomarker list
- **LabOrder** (core, deep) — the request to run a panel for a patient at a lab
- **LabResult** (core, deep) — the reported-back result, embeds its biomarker readings

### NoSQL modeling principles in use

- Design for known access patterns (patient result history, orders by lab/status, matching
  incoming lab callbacks back to orders) rather than for normalization
- No unbounded arrays — anything that grows without bound is its own top-level collection
- Embed only bounded, always-together data (a panel's biomarker list, a result's readings)
- Deliberate denormalization: **snapshot panel definitions and reference ranges onto the
  LabOrder/LabResult at creation time** — this is a compliance/audit requirement (today's
  order must still show what was true today, even if the catalog changes later), not just
  a performance choice
- Separate internal auto-IDs from external identifiers (accession numbers, FHIR resource
  IDs, HL7 message control IDs) — external IDs are indexed fields, not the primary key, to
  support idempotent matching against lab callbacks
- Flat top-level collections with `patientId` reference fields, not deep subcollection
  nesting — supports flexible role-based access patterns later

## Architecture (lean, 3-layer)

```
API layer            — routes & controllers, request/response validation
        |
Service layer          — orchestration; LabOrder carries its own state-transition
        |                 methods (submit(), receiveResult(), cancel()) — not an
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

**Do not** introduce a separate Domain layer, formal Repository interfaces, or domain
events unless explicitly asked — considered and deliberately deferred to keep build scope
proportional to what this project needs right now. Fine to mention as a future evolution,
not as code to write today.

### The centerpiece: LabAdapter abstraction

```ts
interface LabAdapter {
  submitOrder(order: LabOrder): Promise<LabOrderSubmissionResult>;
  parseResult(payload: unknown): LabResult;
}
```

`Hl7Adapter` implements this using HL7-flavored mapping (e.g. ORM^O01-shaped segments);
`FhirAdapter` using FHIR-flavored mapping (`ServiceRequest` / `Observation`). Adapters are
named for the protocol they speak, not the lab that motivated writing them — the factory
looks up the order's `labId` to find that lab's `protocol`, then dispatches to the single
adapter instance registered for that protocol, so every lab configured with a given
protocol shares one adapter. Both adapters simulate a realistic response rather than
calling out to a live endpoint, and both derive every lab-identifying field (facility
codes, resource references) from the order/lab data rather than hardcoding it, so they
stay correct for any lab on that protocol. This single pattern is the primary evidence for
extensibility ("add a lab on an existing protocol = zero new code; add a lab on a new
protocol = one adapter class"), scalability, OOP design pattern usage, and clean separation
of concerns — prioritize polishing this over anything else in the codebase.

### LabOrder as a rich model (not anemic)

`LabOrder` owns its own state transitions and validates them internally rather than having
the service layer mutate a status field directly:

```ts
type LabOrderStatus = 'draft' | 'submitted' | 'accepted' | 'resulted' | 'cancelled';

class LabOrder {
  submit(): void        // draft -> submitted; validates preconditions
  accept(): void         // submitted -> accepted
  receiveResult(result: LabResult): void  // accepted -> resulted
  cancel(): void
}
```

Invalid transitions throw/reject, not silently no-op — this is the "reliability" story.

## Reliability definition (make this explicit in code/README, not just prose)

- Idempotent order submission — retrying a submit must not create a duplicate order; key
  off a client-generated idempotency key or the external accession number
- Explicit LabOrder state machine with guarded transitions
- Audit trail via denormalized snapshots (panel/reference-range data frozen at order time)

## API surface (stub-level implementation is fine, but shape it for real)

- Create / manage lab orders (route to correct lab via adapter, track status)
- Endpoint to receive results (simulated inbound webhook — map payload to LabResult)
- Retrieve a patient's biomarker history (this is what the frontend's trend chart consumes)

Security/compliance: note auth/authz expectations in comments or README (e.g. where a JWT
middleware would sit) rather than implementing real authentication — same logic as the
DB substitution: disclosed and deliberate.

## Working style for this session

- Confirm structural/design decisions before writing implementation code
- Prefer the smallest defensible version of any pattern over the most complete version
- Every non-trivial design choice should be explainable in 1-2 sentences to both a
  non-technical stakeholder and a technical one — if it can't be, simplify it
- This repo's README should explicitly call out what's stubbed (Firestore→JSON,
  Quest/LabCorp calls, auth) and why, so it reads as intentional scoping, not gaps