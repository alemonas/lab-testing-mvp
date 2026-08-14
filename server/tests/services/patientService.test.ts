import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JsonDataStore } from '../../src/data/jsonDataStore.js';
import type { LabResult } from '../../src/models/labResult.js';
import type { Patient } from '../../src/models/patient.js';
import { PatientService } from '../../src/services/patientService.js';

const patient: Patient = {
  id: 'pat_1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  dateOfBirth: '1990-05-14',
  email: 'ada@example.com',
};

const otherPatient: Patient = {
  id: 'pat_2',
  firstName: 'Grace',
  lastName: 'Hopper',
  dateOfBirth: '1985-01-01',
  email: 'grace@example.com',
};

function makeResult(overrides: Partial<LabResult> & Pick<LabResult, 'id' | 'reportedAt'>): LabResult {
  return {
    labOrderId: 'order_1',
    externalOrderId: 'QST-1',
    patientId: patient.id,
    labId: 'lab_quest',
    readings: [
      {
        biomarkerId: 'bm_ldl',
        name: 'LDL Cholesterol',
        value: 90,
        unit: 'mg/dL',
        referenceRange: { low: 0, high: 100 },
      },
    ],
    ...overrides,
  };
}

describe('PatientService', () => {
  let dir: string;
  let dataStore: JsonDataStore;
  let service: PatientService;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'readyrx-patient-service-'));
    const filePath = path.join(dir, 'db.json');
    await writeFile(
      filePath,
      JSON.stringify({
        patients: { [patient.id]: patient, [otherPatient.id]: otherPatient },
        labs: {},
        testPanels: {},
        labOrders: {},
        labResults: {},
      }),
    );
    dataStore = new JsonDataStore(filePath);
    service = new PatientService(dataStore);
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  describe('getPatient', () => {
    it('returns the patient for a known id', async () => {
      await expect(service.getPatient(patient.id)).resolves.toEqual(patient);
    });

    it('throws for an unknown patient id', async () => {
      await expect(service.getPatient('pat_unknown')).rejects.toThrow(/pat_unknown/);
    });
  });

  describe('getBiomarkerHistory', () => {
    it('groups readings by biomarker, ordered chronologically within each series', async () => {
      await dataStore.setDoc(
        'labResults',
        'res_1',
        makeResult({
          id: 'res_1',
          reportedAt: '2026-03-01T00:00:00.000Z',
          readings: [
            { biomarkerId: 'bm_ldl', name: 'LDL Cholesterol', value: 95, unit: 'mg/dL', referenceRange: { low: 0, high: 100 } },
            { biomarkerId: 'bm_hdl', name: 'HDL Cholesterol', value: 55, unit: 'mg/dL', referenceRange: { low: 40, high: 90 } },
          ],
        }),
      );
      await dataStore.setDoc(
        'labResults',
        'res_2',
        makeResult({
          id: 'res_2',
          reportedAt: '2026-01-01T00:00:00.000Z',
          readings: [
            { biomarkerId: 'bm_ldl', name: 'LDL Cholesterol', value: 110, unit: 'mg/dL', referenceRange: { low: 0, high: 100 } },
          ],
        }),
      );

      const history = await service.getBiomarkerHistory(patient.id);

      expect(history.map((entry) => entry.biomarkerId)).toEqual(['bm_hdl', 'bm_ldl']);

      const ldl = history.find((entry) => entry.biomarkerId === 'bm_ldl');
      expect(ldl?.points.map((point) => point.reportedAt)).toEqual([
        '2026-01-01T00:00:00.000Z',
        '2026-03-01T00:00:00.000Z',
      ]);
      expect(ldl?.points.map((point) => point.value)).toEqual([110, 95]);
    });

    it('excludes results belonging to other patients', async () => {
      await dataStore.setDoc(
        'labResults',
        'res_other',
        makeResult({ id: 'res_other', patientId: otherPatient.id, reportedAt: '2026-01-01T00:00:00.000Z' }),
      );

      const history = await service.getBiomarkerHistory(patient.id);

      expect(history).toEqual([]);
    });

    it('returns an empty array for a patient with no results', async () => {
      const history = await service.getBiomarkerHistory(patient.id);
      expect(history).toEqual([]);
    });

    it('throws for an unknown patient id', async () => {
      await expect(service.getBiomarkerHistory('pat_unknown')).rejects.toThrow(/pat_unknown/);
    });
  });
});
