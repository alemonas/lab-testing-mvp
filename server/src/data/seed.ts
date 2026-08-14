import { createLab } from '../models/lab.js';
import { LabOrder } from '../models/labOrder.js';
import { createLabResult, type BiomarkerReading } from '../models/labResult.js';
import { createPatient } from '../models/patient.js';
import { createTestPanel, type TestPanel } from '../models/testPanel.js';
import { dataStore } from './dataStore.js';

/**
 * Populates db.json with realistic catalog/reference data (Labs, TestPanels),
 * a couple of sample Patients, and a resulted LabOrder history for the
 * dashboard's default patient (Maria Alvarez) — enough real data to show a
 * populated trend chart and recent-results grid without hand-crafting API
 * calls first. The history mirrors app/client's mock data draw-for-draw (see
 * client/src/api/mockData.ts) so pointing the dashboard at this real data
 * looks identical to what it always showed in mock mode. Re-running this
 * overwrites the same fixture docs by id (idempotent).
 */

const labs = [
  createLab({ id: 'lab-quest', name: 'Quest Diagnostics', protocol: 'HL7' }),
  createLab({ id: 'lab-labcorp', name: 'LabCorp', protocol: 'FHIR' }),
  createLab({ id: 'lab-umbrellacorp', name: 'UmbrellaCorp', protocol: 'FHIR' }),
];

const testPanels = [
  createTestPanel({
    id: 'panel-longevity-baseline',
    name: 'Longevity Baseline',
    biomarkers: [
      {
        id: 'biomarker-total-cholesterol',
        name: 'Total Cholesterol',
        unit: 'mg/dL',
        referenceRange: { low: 125, high: 200 },
      },
      {
        id: 'biomarker-ldl',
        name: 'LDL Cholesterol',
        unit: 'mg/dL',
        referenceRange: { low: 0, high: 100 },
      },
      {
        id: 'biomarker-hdl',
        name: 'HDL Cholesterol',
        unit: 'mg/dL',
        referenceRange: { low: 40, high: 60 },
      },
      {
        id: 'biomarker-triglycerides',
        name: 'Triglycerides',
        unit: 'mg/dL',
        referenceRange: { low: 0, high: 150 },
      },
      {
        id: 'biomarker-hba1c',
        name: 'Hemoglobin A1c',
        unit: '%',
        referenceRange: { low: 4, high: 5.6 },
      },
      {
        id: 'biomarker-hs-crp',
        name: 'hs-CRP',
        unit: 'mg/L',
        referenceRange: { low: 0, high: 1 },
      },
    ],
  }),
  createTestPanel({
    id: 'panel-basic-metabolic',
    name: 'Basic Metabolic Panel',
    biomarkers: [
      {
        id: 'biomarker-glucose',
        name: 'Glucose',
        unit: 'mg/dL',
        referenceRange: { low: 70, high: 99 },
      },
      {
        id: 'biomarker-sodium',
        name: 'Sodium',
        unit: 'mmol/L',
        referenceRange: { low: 136, high: 145 },
      },
      {
        id: 'biomarker-potassium',
        name: 'Potassium',
        unit: 'mmol/L',
        referenceRange: { low: 3.5, high: 5.1 },
      },
      {
        id: 'biomarker-creatinine',
        name: 'Creatinine',
        unit: 'mg/dL',
        referenceRange: { low: 0.6, high: 1.3 },
      },
    ],
  }),
];

const patients = [
  createPatient({
    id: 'patient-maria-alvarez',
    firstName: 'Maria',
    lastName: 'Alvarez',
    dateOfBirth: '1985-03-22',
    email: 'maria.alvarez@example.com',
    phone: '555-0101',
  }),
  createPatient({
    id: 'patient-james-whitfield',
    firstName: 'James',
    lastName: 'Whitfield',
    dateOfBirth: '1972-11-09',
    email: 'james.whitfield@example.com',
  }),
];

const longevityPanel = testPanels[0]!;

/** Looks up a biomarker's name/unit/referenceRange from the panel catalog so draws below only have to state the value. */
function reading(panel: TestPanel, biomarkerId: string, value: number): BiomarkerReading {
  const biomarker = panel.biomarkers.find((b) => b.id === biomarkerId);
  if (!biomarker) {
    throw new Error(`Seed data references unknown biomarker "${biomarkerId}" for panel "${panel.id}"`);
  }
  return { biomarkerId: biomarker.id, name: biomarker.name, unit: biomarker.unit, value, referenceRange: biomarker.referenceRange };
}

interface SeedDraw {
  orderId: string;
  resultId: string;
  externalOrderId: string;
  reportedAt: string;
  readings: BiomarkerReading[];
}

/**
 * Five draws over ~5 months, matching client/src/api/mockData.ts's DRAWS
 * exactly: LDL, total cholesterol, and triglycerides trend down into range;
 * HDL and HbA1c stay stable in range; hs-CRP stays elevated throughout.
 */
const mariaLongevityDraws: SeedDraw[] = [
  {
    orderId: 'order-maria-longevity-1',
    resultId: 'result-maria-longevity-1',
    externalOrderId: 'LC-SEED0001',
    reportedAt: '2026-03-14T09:00:00.000Z',
    readings: [
      reading(longevityPanel, 'biomarker-total-cholesterol', 212),
      reading(longevityPanel, 'biomarker-ldl', 138),
      reading(longevityPanel, 'biomarker-hdl', 54),
      reading(longevityPanel, 'biomarker-triglycerides', 165),
      reading(longevityPanel, 'biomarker-hba1c', 5.5),
      reading(longevityPanel, 'biomarker-hs-crp', 2.1),
    ],
  },
  {
    orderId: 'order-maria-longevity-2',
    resultId: 'result-maria-longevity-2',
    externalOrderId: 'LC-SEED0002',
    reportedAt: '2026-04-18T09:00:00.000Z',
    readings: [
      reading(longevityPanel, 'biomarker-total-cholesterol', 200),
      reading(longevityPanel, 'biomarker-ldl', 126),
      reading(longevityPanel, 'biomarker-hdl', 55),
      reading(longevityPanel, 'biomarker-triglycerides', 150),
      reading(longevityPanel, 'biomarker-hba1c', 5.4),
      reading(longevityPanel, 'biomarker-hs-crp', 1.8),
    ],
  },
  {
    orderId: 'order-maria-longevity-3',
    resultId: 'result-maria-longevity-3',
    externalOrderId: 'LC-SEED0003',
    reportedAt: '2026-05-16T09:00:00.000Z',
    readings: [
      reading(longevityPanel, 'biomarker-total-cholesterol', 190),
      reading(longevityPanel, 'biomarker-ldl', 118),
      reading(longevityPanel, 'biomarker-hdl', 56),
      reading(longevityPanel, 'biomarker-triglycerides', 142),
      reading(longevityPanel, 'biomarker-hba1c', 5.3),
      reading(longevityPanel, 'biomarker-hs-crp', 1.6),
    ],
  },
  {
    orderId: 'order-maria-longevity-4',
    resultId: 'result-maria-longevity-4',
    externalOrderId: 'LC-SEED0004',
    reportedAt: '2026-06-20T09:00:00.000Z',
    readings: [
      reading(longevityPanel, 'biomarker-total-cholesterol', 182),
      reading(longevityPanel, 'biomarker-ldl', 108),
      reading(longevityPanel, 'biomarker-hdl', 57),
      reading(longevityPanel, 'biomarker-triglycerides', 130),
      reading(longevityPanel, 'biomarker-hba1c', 5.3),
      reading(longevityPanel, 'biomarker-hs-crp', 1.3),
    ],
  },
  {
    orderId: 'order-maria-longevity-5',
    resultId: 'result-maria-longevity-5',
    externalOrderId: 'LC-SEED0005',
    reportedAt: '2026-08-10T09:00:00.000Z',
    readings: [
      reading(longevityPanel, 'biomarker-total-cholesterol', 175),
      reading(longevityPanel, 'biomarker-ldl', 92),
      reading(longevityPanel, 'biomarker-hdl', 58),
      reading(longevityPanel, 'biomarker-triglycerides', 118),
      reading(longevityPanel, 'biomarker-hba1c', 5.2),
      reading(longevityPanel, 'biomarker-hs-crp', 1.1),
    ],
  },
];

/**
 * Drives a draw through the same draft -> submit -> accept -> receiveResult
 * transitions LabOrderService/ResultService would, rather than hand-writing
 * final-state JSON — so seeded orders/results are exactly what the real
 * lifecycle produces, with LabOrder's own transition guards enforced.
 */
async function seedResultedOrder(patientId: string, labId: string, panel: TestPanel, draw: SeedDraw): Promise<void> {
  const order = new LabOrder({
    id: draw.orderId,
    patientId,
    labId,
    idempotencyKey: `seed-${draw.orderId}`,
    panelSnapshot: panel,
    protocol: 'FHIR', // matches lab-labcorp's default protocol, the only lab seedResultedOrder is called with
  });
  order.submit();
  order.accept(draw.externalOrderId);

  const result = createLabResult({
    id: draw.resultId,
    labOrderId: order.id,
    externalOrderId: draw.externalOrderId,
    patientId,
    labId,
    readings: draw.readings,
    reportedAt: draw.reportedAt,
  });
  order.receiveResult(result);

  await dataStore.setDoc('labOrders', order.id, order);
  await dataStore.setDoc('labResults', result.id, result);
}

async function seed(): Promise<void> {
  for (const lab of labs) {
    await dataStore.setDoc('labs', lab.id, lab);
  }
  for (const panel of testPanels) {
    await dataStore.setDoc('testPanels', panel.id, panel);
  }
  for (const patient of patients) {
    await dataStore.setDoc('patients', patient.id, patient);
  }
  for (const draw of mariaLongevityDraws) {
    await seedResultedOrder('patient-maria-alvarez', 'lab-labcorp', longevityPanel, draw);
  }

  console.log(
    `Seeded ${labs.length} labs, ${testPanels.length} test panels, ${patients.length} patients, ` +
      `${mariaLongevityDraws.length} lab results for patient-maria-alvarez.`,
  );
}

seed().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
