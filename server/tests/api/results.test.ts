import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdapterFactory } from '../../src/adapters/adapterFactory.js';
import { createApp } from '../../src/api/app.js';
import { JsonDataStore } from '../../src/data/jsonDataStore.js';
import { LabOrder } from '../../src/models/labOrder.js';
import type { TestPanel } from '../../src/models/testPanel.js';
import { LabOrderService } from '../../src/services/labOrderService.js';
import { PatientService } from '../../src/services/patientService.js';
import { ResultService } from '../../src/services/resultService.js';

const testPanel: TestPanel = {
  id: 'panel_longevity',
  name: 'Longevity Baseline',
  biomarkers: [
    { id: 'bm_ldl', name: 'LDL Cholesterol', unit: 'mg/dL', referenceRange: { low: 0, high: 100 } },
  ],
};

/** Builds the ORU^R01-shaped payload Quest would send back for a submitted order. */
function buildOruR01Fixture(order: LabOrder, externalOrderId: string): string {
  const segments = [
    'MSH|^~\\&|QUEST|QUEST_LAB|READYRX|READYRX_LAB|2026-08-12T00:00:00.000Z||ORU^R01|msg_1|P|2.3',
    `PID|1||${order.patientId}`,
    `OBR|1|${order.id}|${externalOrderId}|${testPanel.id}^${testPanel.name}|${order.labId}`,
    'OBX|1|NM|bm_ldl^LDL Cholesterol||92|mg/dL|0-100|||F',
  ];
  return segments.join('\r');
}

describe('results webhook API', () => {
  let dir: string;
  let app: Express;
  let dataStore: JsonDataStore;
  let labOrderService: LabOrderService;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'readyrx-results-api-'));
    const filePath = path.join(dir, 'db.json');
    await writeFile(
      filePath,
      JSON.stringify({
        patients: {},
        labs: { lab_quest: { id: 'lab_quest', name: 'Quest Diagnostics', protocol: 'HL7' } },
        testPanels: { [testPanel.id]: testPanel },
        labOrders: {},
        labResults: {},
      }),
    );
    dataStore = new JsonDataStore(filePath);
    const adapterFactory = new AdapterFactory(dataStore);
    labOrderService = new LabOrderService(dataStore, adapterFactory);
    const resultService = new ResultService(dataStore, adapterFactory);
    const patientService = new PatientService(dataStore);
    app = createApp({ labOrderService, resultService, patientService });
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  describe('POST /results/webhook', () => {
    it('parses the payload and transitions the matching order to resulted', async () => {
      const draft = await labOrderService.createDraft({
        patientId: 'pat_1',
        labId: 'lab_quest',
        testPanelId: testPanel.id,
        idempotencyKey: 'idem_1',
      });
      const submitted = await labOrderService.submit(draft.id);
      const payload = buildOruR01Fixture(submitted, submitted.externalOrderId!);

      const res = await request(app).post('/results/webhook').send({ labId: 'lab_quest', payload });

      expect(res.status).toBe(201);
      expect(res.body.labOrderId).toBe(submitted.id);
      expect(res.body.externalOrderId).toBe(submitted.externalOrderId);

      const updatedOrder = await labOrderService.getById(submitted.id);
      expect(updatedOrder.status).toBe('resulted');
    });

    it('returns 404 when the payload references an order that does not exist', async () => {
      const draft = await labOrderService.createDraft({
        patientId: 'pat_1',
        labId: 'lab_quest',
        testPanelId: testPanel.id,
        idempotencyKey: 'idem_1',
      });
      const submitted = await labOrderService.submit(draft.id);
      const payload = buildOruR01Fixture(submitted, 'QST-UNMATCHED');

      const res = await request(app).post('/results/webhook').send({ labId: 'lab_quest', payload });

      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/QST-UNMATCHED/);
    });

    it('returns 404 for an unknown labId', async () => {
      const res = await request(app)
        .post('/results/webhook')
        .send({ labId: 'lab_unknown', payload: 'irrelevant' });

      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/lab_unknown/);
    });

    it('returns 400 when labId is missing', async () => {
      const res = await request(app).post('/results/webhook').send({ payload: 'irrelevant' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/labId/);
    });

    it('returns 400 when payload is missing', async () => {
      const res = await request(app).post('/results/webhook').send({ labId: 'lab_quest' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/payload/);
    });

    it('returns 400 for a malformed payload', async () => {
      const res = await request(app)
        .post('/results/webhook')
        .send({ labId: 'lab_quest', payload: 'not a valid HL7 message' });

      expect(res.status).toBe(400);
    });
  });
});
