# Manual testing notes

Scratch notes for manually exercising the API with `curl`, covering the full
`order -> result -> history` flow for both lab integration protocols, plus
overriding a lab's default protocol per order. See the README's "Example:
full order -> result -> history flow" and "Example: overriding a lab's
default protocol per order" for the canonical walkthroughs these expand on.

## Setup

```bash
npm run seed    # (re)seeds labs, testPanels, patients — safe to re-run
npm run dev     # starts the API on :3000
```

## Dummy data (from `src/data/seed.ts`)

| Kind | id | Notes |
|---|---|---|
| Patient | `patient-maria-alvarez` | Maria Alvarez, DOB 1985-03-22 |
| Patient | `patient-james-whitfield` | James Whitfield, DOB 1972-11-09 |
| Lab | `lab-quest` | Quest Diagnostics — **HL7** protocol (default; can be overridden per order — see Scenario C) |
| Lab | `lab-labcorp` | LabCorp — **FHIR** protocol (default; overridable the same way) |
| TestPanel | `panel-longevity-baseline` | 6 biomarkers (cholesterol panel + HbA1c + hs-CRP) |
| TestPanel | `panel-basic-metabolic` | 4 biomarkers (glucose, sodium, potassium, creatinine) |

`labOrders` and `labResults` aren't seeded — they only exist once you create
them below. `externalOrderId` is randomly generated per order, so copy it out
of each response rather than hardcoding it.

---

## Scenario A: Quest (HL7) — Maria Alvarez / Longevity Baseline

**1. Create + submit the order**

```bash
curl -X POST localhost:3000/orders -H 'Content-Type: application/json' -d '{
  "patientId": "patient-maria-alvarez",
  "labId": "lab-quest",
  "testPanelId": "panel-longevity-baseline",
  "idempotencyKey": "notes-quest-order-1"
}'
```

`-> 201`, order is `accepted`. Copy `id` and `externalOrderId` (e.g.
`QST-A1B2C3D4`) from the response for the next step.

**2. Simulate Quest's HL7 result callback**

Substitute `<order-id>` and `<externalOrderId>` from step 1. All 6 biomarker
ids come from `panel-longevity-baseline` above.

```bash
curl -X POST localhost:3000/results/webhook -H 'Content-Type: application/json' -d '{
  "labId": "lab-quest",
  "payload": "MSH|^~\\&|QUEST|QUEST_LAB|LABRX|LABRX_LAB|2026-08-12T12:00:00Z||ORU^R01|msg1|P|2.3\rPID|1||patient-maria-alvarez\rOBR|1|<order-id>|<externalOrderId>|panel-longevity-baseline^Longevity Baseline|lab-quest\rOBX|1|NM|biomarker-total-cholesterol^Total Cholesterol||178|mg/dL|125-200|||F\rOBX|2|NM|biomarker-ldl^LDL Cholesterol||88|mg/dL|0-100|||F\rOBX|3|NM|biomarker-hdl^HDL Cholesterol||52|mg/dL|40-60|||F\rOBX|4|NM|biomarker-triglycerides^Triglycerides||95|mg/dL|0-150|||F\rOBX|5|NM|biomarker-hba1c^Hemoglobin A1c||5.1|%|4-5.6|||F\rOBX|6|NM|biomarker-hs-crp^hs-CRP||0.6|mg/L|0-1|||F"
}'
```

`-> 201`, order transitions to `resulted`.

**3. Read the trend-chart endpoint**

```bash
curl localhost:3000/patients/patient-maria-alvarez/biomarkers
```

---

## Scenario B: LabCorp (FHIR) — James Whitfield / Basic Metabolic Panel

**1. Create + submit the order**

```bash
curl -X POST localhost:3000/orders -H 'Content-Type: application/json' -d '{
  "patientId": "patient-james-whitfield",
  "labId": "lab-labcorp",
  "testPanelId": "panel-basic-metabolic",
  "idempotencyKey": "notes-labcorp-order-1"
}'
```

`-> 201`, order is `accepted`. Copy `id` and `externalOrderId` (e.g.
`LC-A1B2C3D4`) for the next step.

**2. Simulate LabCorp's FHIR Bundle callback**

Substitute `<order-id>` and `<externalOrderId>` from step 1.
`DiagnosticReport.basedOn` must reference the LabOrder id,
`DiagnosticReport.identifier[0].value` must be the externalOrderId — that's
what idempotent matching keys off.

```bash
curl -X POST localhost:3000/results/webhook -H 'Content-Type: application/json' -d '{
  "labId": "lab-labcorp",
  "payload": {
    "resourceType": "Bundle",
    "type": "collection",
    "entry": [
      {
        "resource": {
          "resourceType": "DiagnosticReport",
          "id": "notes-diagnostic-report-1",
          "status": "final",
          "basedOn": [{ "reference": "ServiceRequest/<order-id>" }],
          "identifier": [{ "value": "<externalOrderId>" }],
          "subject": { "reference": "Patient/patient-james-whitfield" },
          "performer": [{ "reference": "Organization/lab-labcorp" }],
          "effectiveDateTime": "2026-08-12T12:00:00Z",
          "result": [
            { "reference": "Observation/notes-obs-glucose" },
            { "reference": "Observation/notes-obs-sodium" },
            { "reference": "Observation/notes-obs-potassium" },
            { "reference": "Observation/notes-obs-creatinine" }
          ]
        }
      },
      {
        "resource": {
          "resourceType": "Observation",
          "id": "notes-obs-glucose",
          "code": { "coding": [{ "code": "biomarker-glucose", "display": "Glucose" }] },
          "valueQuantity": { "value": 91, "unit": "mg/dL" },
          "referenceRange": [{ "low": { "value": 70 }, "high": { "value": 99 } }]
        }
      },
      {
        "resource": {
          "resourceType": "Observation",
          "id": "notes-obs-sodium",
          "code": { "coding": [{ "code": "biomarker-sodium", "display": "Sodium" }] },
          "valueQuantity": { "value": 140, "unit": "mmol/L" },
          "referenceRange": [{ "low": { "value": 136 }, "high": { "value": 145 } }]
        }
      },
      {
        "resource": {
          "resourceType": "Observation",
          "id": "notes-obs-potassium",
          "code": { "coding": [{ "code": "biomarker-potassium", "display": "Potassium" }] },
          "valueQuantity": { "value": 4.2, "unit": "mmol/L" },
          "referenceRange": [{ "low": { "value": 3.5 }, "high": { "value": 5.1 } }]
        }
      },
      {
        "resource": {
          "resourceType": "Observation",
          "id": "notes-obs-creatinine",
          "code": { "coding": [{ "code": "biomarker-creatinine", "display": "Creatinine" }] },
          "valueQuantity": { "value": 1.0, "unit": "mg/dL" },
          "referenceRange": [{ "low": { "value": 0.6 }, "high": { "value": 1.3 } }]
        }
      }
    ]
  }
}'
```

`-> 201`, order transitions to `resulted`.

**3. Read the trend-chart endpoint**

```bash
curl localhost:3000/patients/patient-james-whitfield/biomarkers
```

---

## Scenario C: Quest with a FHIR override — one lab, two protocols

Proves a single lab isn't locked to its default protocol: `lab-quest`
defaults to HL7 (Scenario A), but a specific order can override that to
FHIR. Reuses Maria Alvarez / `panel-longevity-baseline` from Scenario A so
the only thing that changes is the added `protocol` field — everything else
about `lab-quest` is unchanged.

**1. Create + submit the order with an explicit `protocol` override**

```bash
curl -X POST localhost:3000/orders -H 'Content-Type: application/json' -d '{
  "patientId": "patient-maria-alvarez",
  "labId": "lab-quest",
  "testPanelId": "panel-longevity-baseline",
  "idempotencyKey": "notes-quest-fhir-override-1",
  "protocol": "FHIR"
}'
```

`-> 201`, order is `accepted` with `"protocol": "FHIR"` and an
`externalOrderId` like `LC-A1B2C3D4` — the `LC-` prefix (from `FhirAdapter`)
instead of Scenario A's `QST-` prefix is the tell that the override worked.
Copy `id` and `externalOrderId` for the next step.

**2. Simulate a FHIR result callback for this HL7-default lab**

`protocol` is required here too — the webhook can't infer it from the order
before parsing the payload, since it doesn't know *which* order until after
parsing. Substitute `<order-id>` and `<externalOrderId>` from step 1.

```bash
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
          "id": "notes-diagnostic-report-quest-fhir",
          "status": "final",
          "basedOn": [{ "reference": "ServiceRequest/<order-id>" }],
          "identifier": [{ "value": "<externalOrderId>" }],
          "subject": { "reference": "Patient/patient-maria-alvarez" },
          "performer": [{ "reference": "Organization/lab-quest" }],
          "effectiveDateTime": "2026-08-12T12:00:00Z",
          "result": [
            { "reference": "Observation/notes-obs-total-chol" },
            { "reference": "Observation/notes-obs-ldl" },
            { "reference": "Observation/notes-obs-hdl" }
          ]
        }
      },
      {
        "resource": {
          "resourceType": "Observation",
          "id": "notes-obs-total-chol",
          "code": { "coding": [{ "code": "biomarker-total-cholesterol", "display": "Total Cholesterol" }] },
          "valueQuantity": { "value": 178, "unit": "mg/dL" },
          "referenceRange": [{ "low": { "value": 125 }, "high": { "value": 200 } }]
        }
      },
      {
        "resource": {
          "resourceType": "Observation",
          "id": "notes-obs-ldl",
          "code": { "coding": [{ "code": "biomarker-ldl", "display": "LDL Cholesterol" }] },
          "valueQuantity": { "value": 88, "unit": "mg/dL" },
          "referenceRange": [{ "low": { "value": 0 }, "high": { "value": 100 } }]
        }
      },
      {
        "resource": {
          "resourceType": "Observation",
          "id": "notes-obs-hdl",
          "code": { "coding": [{ "code": "biomarker-hdl", "display": "HDL Cholesterol" }] },
          "valueQuantity": { "value": 52, "unit": "mg/dL" },
          "referenceRange": [{ "low": { "value": 40 }, "high": { "value": 60 } }]
        }
      }
    ]
  }
}'
```

`-> 201`, order transitions to `resulted`.

**3. Read the trend-chart endpoint**

```bash
curl localhost:3000/patients/patient-maria-alvarez/biomarkers
```

Note this merges into the *same* biomarker history as Scenario A's HL7
result, since both are just readings for `patient-maria-alvarez` — the
protocol used to deliver a result is an integration detail, invisible to
the patient-facing history.

---

## Other endpoints worth poking at manually

```bash
# Single order lookup
curl localhost:3000/orders/<order-id>

# List orders, filtered
curl 'localhost:3000/orders?labId=lab-quest'
curl 'localhost:3000/orders?status=accepted'

# Cancel an order (409 if already resulted/cancelled)
curl -X POST localhost:3000/orders/<order-id>/cancel

# Retry the same idempotencyKey — returns the existing order, no duplicate
curl -X POST localhost:3000/orders -H 'Content-Type: application/json' -d '{
  "patientId": "patient-maria-alvarez",
  "labId": "lab-quest",
  "testPanelId": "panel-longevity-baseline",
  "idempotencyKey": "notes-quest-order-1"
}'
```

## Error cases worth checking

```bash
# 404 — unknown patient
curl localhost:3000/patients/nope/biomarkers

# 400 — missing required field
curl -X POST localhost:3000/orders -H 'Content-Type: application/json' -d '{
  "patientId": "patient-maria-alvarez"
}'

# 404 — webhook payload references an order that doesn't exist
curl -X POST localhost:3000/results/webhook -H 'Content-Type: application/json' -d '{
  "labId": "lab-quest",
  "payload": "MSH|^~\\&|QUEST|QUEST_LAB|LABRX|LABRX_LAB|2026-08-12T12:00:00Z||ORU^R01|msg1|P|2.3\rPID|1||patient-maria-alvarez\rOBR|1|nonexistent-order-id|QST-00000000|panel-longevity-baseline^Longevity Baseline|lab-quest\rOBX|1|NM|biomarker-ldl^LDL Cholesterol||88|mg/dL|0-100|||F"
}'

# 409 — cancel an order that's already resulted (use an order id from Scenario A/B)
curl -X POST localhost:3000/orders/<resulted-order-id>/cancel

# 400 — invalid protocol override (must be "HL7" or "FHIR")
curl -X POST localhost:3000/orders -H 'Content-Type: application/json' -d '{
  "patientId": "patient-maria-alvarez",
  "labId": "lab-quest",
  "testPanelId": "panel-longevity-baseline",
  "idempotencyKey": "notes-bad-protocol-1",
  "protocol": "not-a-protocol"
}'
```
