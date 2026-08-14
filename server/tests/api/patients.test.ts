import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdapterFactory } from '../../src/adapters/adapterFactory.js';
import { createApp } from '../../src/api/app.js';
import { JsonDataStore } from '../../src/data/jsonDataStore.js';
import type { LabResult } from '../../src/models/labResult.js';
import type { Patient } from '../../src/models/patient.js';
import { LabOrderService } from '../../src/services/labOrderService.js';
import { PatientService } from '../../src/services/patientService.js';
import { ResultService } from '../../src/services/resultService.js';

const patient: Patient = {
  id: 'pat_1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  dateOfBirth: '1990-05-14',
  email: 'ada@example.com',
};

const labResult: LabResult = {
  id: 'res_1',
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
  reportedAt: '2026-01-01T00:00:00.000Z',
};

describe('patients API', () => {
  let dir: string;
  let app: Express;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'readyrx-patients-api-'));
    const filePath = path.join(dir, 'db.json');
    await writeFile(
      filePath,
      JSON.stringify({
        patients: { [patient.id]: patient },
        labs: {},
        testPanels: {},
        labOrders: {},
        labResults: { [labResult.id]: labResult },
      }),
    );
    const dataStore = new JsonDataStore(filePath);
    const adapterFactory = new AdapterFactory(dataStore);
    const labOrderService = new LabOrderService(dataStore, adapterFactory);
    const resultService = new ResultService(dataStore, adapterFactory);
    const patientService = new PatientService(dataStore);
    app = createApp({ labOrderService, resultService, patientService });
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  describe('GET /patients/:id', () => {
    it('returns the patient', async () => {
      const res = await request(app).get(`/patients/${patient.id}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual(patient);
    });

    it('returns 404 for an unknown patient id', async () => {
      const res = await request(app).get('/patients/pat_unknown');

      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/pat_unknown/);
    });
  });

  describe('GET /patients/:id/biomarkers', () => {
    it('returns the biomarker history grouped for a trend chart', async () => {
      const res = await request(app).get(`/patients/${patient.id}/biomarkers`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([
        {
          biomarkerId: 'bm_ldl',
          name: 'LDL Cholesterol',
          points: [
            {
              labResultId: labResult.id,
              value: 90,
              unit: 'mg/dL',
              referenceRange: { low: 0, high: 100 },
              reportedAt: '2026-01-01T00:00:00.000Z',
            },
          ],
        },
      ]);
    });

    it('returns 404 for an unknown patient id', async () => {
      const res = await request(app).get('/patients/pat_unknown/biomarkers');

      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/pat_unknown/);
    });
  });
});
