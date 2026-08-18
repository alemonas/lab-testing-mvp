import type { BiomarkerHistoryEntry, Patient, ReferenceRange } from '../domain/patient-dashboard.types';

/**
 * Matches the patient already seeded in app/server/src/data/seed.ts, so this
 * mock is drop-in compatible with the real endpoint — no ID changes needed
 * when the http impl takes over (see CLAUDE.md).
 */
export const MOCK_PATIENT: Patient = {
  id: 'patient-maria-alvarez',
  firstName: 'Maria',
  lastName: 'Alvarez',
  dateOfBirth: '1985-03-22',
  email: 'maria.alvarez@example.com',
  phone: '555-0101',
};

interface MockReading {
  biomarkerId: string;
  name: string;
  value: number;
  unit: string;
  referenceRange: ReferenceRange;
}

interface MockDraw {
  labResultId: string;
  reportedAt: string;
  readings: MockReading[];
}

// Reference ranges match app/server/src/data/seed.ts's "Longevity Baseline" panel.
const TOTAL_CHOLESTEROL: ReferenceRange = { low: 125, high: 200 };
const LDL: ReferenceRange = { low: 0, high: 100 };
const HDL: ReferenceRange = { low: 40, high: 60 };
const TRIGLYCERIDES: ReferenceRange = { low: 0, high: 150 };
const HBA1C: ReferenceRange = { low: 4, high: 5.6 };
const HS_CRP: ReferenceRange = { low: 0, high: 1 };

/**
 * Five draws over ~5 months. LDL, total cholesterol, and triglycerides trend
 * down into range (a believable "improving" story); HDL and HbA1c stay
 * stable in range; hs-CRP stays elevated throughout — giving the recent
 * results grid a realistic mix of statuses to render, rather than an
 * all-good fixture that would never exercise the "above range" styling.
 */
const DRAWS: MockDraw[] = [
  {
    labResultId: 'mock-result-1',
    reportedAt: '2026-03-14T09:00:00.000Z',
    readings: [
      {
        biomarkerId: 'biomarker-total-cholesterol',
        name: 'Total Cholesterol',
        value: 212,
        unit: 'mg/dL',
        referenceRange: TOTAL_CHOLESTEROL,
      },
      {
        biomarkerId: 'biomarker-ldl',
        name: 'LDL Cholesterol',
        value: 138,
        unit: 'mg/dL',
        referenceRange: LDL,
      },
      {
        biomarkerId: 'biomarker-hdl',
        name: 'HDL Cholesterol',
        value: 54,
        unit: 'mg/dL',
        referenceRange: HDL,
      },
      {
        biomarkerId: 'biomarker-triglycerides',
        name: 'Triglycerides',
        value: 165,
        unit: 'mg/dL',
        referenceRange: TRIGLYCERIDES,
      },
      {
        biomarkerId: 'biomarker-hba1c',
        name: 'Hemoglobin A1c',
        value: 5.5,
        unit: '%',
        referenceRange: HBA1C,
      },
      {
        biomarkerId: 'biomarker-hs-crp',
        name: 'hs-CRP',
        value: 2.1,
        unit: 'mg/L',
        referenceRange: HS_CRP,
      },
    ],
  },
  {
    labResultId: 'mock-result-2',
    reportedAt: '2026-04-18T09:00:00.000Z',
    readings: [
      {
        biomarkerId: 'biomarker-total-cholesterol',
        name: 'Total Cholesterol',
        value: 200,
        unit: 'mg/dL',
        referenceRange: TOTAL_CHOLESTEROL,
      },
      {
        biomarkerId: 'biomarker-ldl',
        name: 'LDL Cholesterol',
        value: 126,
        unit: 'mg/dL',
        referenceRange: LDL,
      },
      {
        biomarkerId: 'biomarker-hdl',
        name: 'HDL Cholesterol',
        value: 55,
        unit: 'mg/dL',
        referenceRange: HDL,
      },
      {
        biomarkerId: 'biomarker-triglycerides',
        name: 'Triglycerides',
        value: 150,
        unit: 'mg/dL',
        referenceRange: TRIGLYCERIDES,
      },
      {
        biomarkerId: 'biomarker-hba1c',
        name: 'Hemoglobin A1c',
        value: 5.4,
        unit: '%',
        referenceRange: HBA1C,
      },
      {
        biomarkerId: 'biomarker-hs-crp',
        name: 'hs-CRP',
        value: 1.8,
        unit: 'mg/L',
        referenceRange: HS_CRP,
      },
    ],
  },
  {
    labResultId: 'mock-result-3',
    reportedAt: '2026-05-16T09:00:00.000Z',
    readings: [
      {
        biomarkerId: 'biomarker-total-cholesterol',
        name: 'Total Cholesterol',
        value: 190,
        unit: 'mg/dL',
        referenceRange: TOTAL_CHOLESTEROL,
      },
      {
        biomarkerId: 'biomarker-ldl',
        name: 'LDL Cholesterol',
        value: 118,
        unit: 'mg/dL',
        referenceRange: LDL,
      },
      {
        biomarkerId: 'biomarker-hdl',
        name: 'HDL Cholesterol',
        value: 56,
        unit: 'mg/dL',
        referenceRange: HDL,
      },
      {
        biomarkerId: 'biomarker-triglycerides',
        name: 'Triglycerides',
        value: 142,
        unit: 'mg/dL',
        referenceRange: TRIGLYCERIDES,
      },
      {
        biomarkerId: 'biomarker-hba1c',
        name: 'Hemoglobin A1c',
        value: 5.3,
        unit: '%',
        referenceRange: HBA1C,
      },
      {
        biomarkerId: 'biomarker-hs-crp',
        name: 'hs-CRP',
        value: 1.6,
        unit: 'mg/L',
        referenceRange: HS_CRP,
      },
    ],
  },
  {
    labResultId: 'mock-result-4',
    reportedAt: '2026-06-20T09:00:00.000Z',
    readings: [
      {
        biomarkerId: 'biomarker-total-cholesterol',
        name: 'Total Cholesterol',
        value: 182,
        unit: 'mg/dL',
        referenceRange: TOTAL_CHOLESTEROL,
      },
      {
        biomarkerId: 'biomarker-ldl',
        name: 'LDL Cholesterol',
        value: 108,
        unit: 'mg/dL',
        referenceRange: LDL,
      },
      {
        biomarkerId: 'biomarker-hdl',
        name: 'HDL Cholesterol',
        value: 57,
        unit: 'mg/dL',
        referenceRange: HDL,
      },
      {
        biomarkerId: 'biomarker-triglycerides',
        name: 'Triglycerides',
        value: 130,
        unit: 'mg/dL',
        referenceRange: TRIGLYCERIDES,
      },
      {
        biomarkerId: 'biomarker-hba1c',
        name: 'Hemoglobin A1c',
        value: 5.3,
        unit: '%',
        referenceRange: HBA1C,
      },
      {
        biomarkerId: 'biomarker-hs-crp',
        name: 'hs-CRP',
        value: 1.3,
        unit: 'mg/L',
        referenceRange: HS_CRP,
      },
    ],
  },
  {
    labResultId: 'mock-result-5',
    reportedAt: '2026-08-10T09:00:00.000Z',
    readings: [
      {
        biomarkerId: 'biomarker-total-cholesterol',
        name: 'Total Cholesterol',
        value: 175,
        unit: 'mg/dL',
        referenceRange: TOTAL_CHOLESTEROL,
      },
      {
        biomarkerId: 'biomarker-ldl',
        name: 'LDL Cholesterol',
        value: 92,
        unit: 'mg/dL',
        referenceRange: LDL,
      },
      {
        biomarkerId: 'biomarker-hdl',
        name: 'HDL Cholesterol',
        value: 58,
        unit: 'mg/dL',
        referenceRange: HDL,
      },
      {
        biomarkerId: 'biomarker-triglycerides',
        name: 'Triglycerides',
        value: 118,
        unit: 'mg/dL',
        referenceRange: TRIGLYCERIDES,
      },
      {
        biomarkerId: 'biomarker-hba1c',
        name: 'Hemoglobin A1c',
        value: 5.2,
        unit: '%',
        referenceRange: HBA1C,
      },
      {
        biomarkerId: 'biomarker-hs-crp',
        name: 'hs-CRP',
        value: 1.1,
        unit: 'mg/L',
        referenceRange: HS_CRP,
      },
    ],
  },
];

/**
 * Groups draws into per-biomarker series, chronologically ascending — the
 * same grouping PatientService.getBiomarkerHistory does server-side, kept
 * here so the mock is generated the same way the real data is, not just
 * shaped like it.
 */
function buildBiomarkerHistory(draws: MockDraw[]): BiomarkerHistoryEntry[] {
  const byBiomarker = new Map<string, BiomarkerHistoryEntry>();

  for (const draw of draws) {
    for (const reading of draw.readings) {
      let entry = byBiomarker.get(reading.biomarkerId);
      if (!entry) {
        entry = { biomarkerId: reading.biomarkerId, name: reading.name, points: [] };
        byBiomarker.set(reading.biomarkerId, entry);
      }
      entry.points.push({
        labResultId: draw.labResultId,
        value: reading.value,
        unit: reading.unit,
        referenceRange: reading.referenceRange,
        reportedAt: draw.reportedAt,
      });
    }
  }

  const entries = [...byBiomarker.values()];
  for (const entry of entries) {
    entry.points.sort((a, b) => a.reportedAt.localeCompare(b.reportedAt));
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));

  return entries;
}

export const MOCK_BIOMARKER_HISTORY: BiomarkerHistoryEntry[] = buildBiomarkerHistory(DRAWS);
