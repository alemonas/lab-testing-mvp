import { createLab } from '../models/lab.js';
import { createPatient } from '../models/patient.js';
import { createTestPanel } from '../models/testPanel.js';
import { dataStore } from './dataStore.js';

/**
 * Populates db.json with realistic catalog/reference data (Labs, TestPanels)
 * and a couple of sample Patients — no LabOrders/LabResults, since those are
 * created by exercising the API. Re-running this overwrites those three
 * collections with the same fixture data (idempotent).
 */

const labs = [
  createLab({ id: 'lab-quest', name: 'Quest Diagnostics', protocol: 'HL7' }),
  createLab({ id: 'lab-labcorp', name: 'LabCorp', protocol: 'FHIR' }),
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

  console.log(
    `Seeded ${labs.length} labs, ${testPanels.length} test panels, ${patients.length} patients.`,
  );
}

seed().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
