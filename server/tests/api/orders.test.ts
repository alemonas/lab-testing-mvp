import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdapterFactory } from '../../src/adapters/adapterFactory.js';
import { createApp } from '../../src/api/app.js';
import { JsonDataStore } from '../../src/data/jsonDataStore.js';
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

const validOrderInput = {
  patientId: 'pat_1',
  labId: 'lab_quest',
  testPanelId: testPanel.id,
  idempotencyKey: 'idem_1',
};

describe('orders API', () => {
  let dir: string;
  let app: Express;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'labrx-orders-api-'));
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

  describe('POST /orders', () => {
    it('creates and submits an order, returning it accepted with an externalOrderId', async () => {
      const res = await request(app).post('/orders').send(validOrderInput);

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('accepted');
      expect(res.body.externalOrderId).toMatch(/^QST-/);
      expect(res.body.patientId).toBe(validOrderInput.patientId);
    });

    it('rejects a request missing a required field', async () => {
      const res = await request(app)
        .post('/orders')
        .send({ ...validOrderInput, idempotencyKey: undefined });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/idempotencyKey/);
    });

    it('returns 404 when the testPanelId does not exist', async () => {
      const res = await request(app)
        .post('/orders')
        .send({ ...validOrderInput, testPanelId: 'panel_unknown' });

      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/panel_unknown/);
    });

    it('returns 404 when the labId does not exist', async () => {
      const res = await request(app)
        .post('/orders')
        .send({ ...validOrderInput, labId: 'lab_unknown' });

      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/lab_unknown/);
    });

    it('submits via an explicit protocol override instead of the lab default', async () => {
      const res = await request(app)
        .post('/orders')
        .send({ ...validOrderInput, protocol: 'FHIR' });

      expect(res.status).toBe(201);
      expect(res.body.protocol).toBe('FHIR');
      expect(res.body.externalOrderId).toMatch(/^LC-/);
    });

    it('returns 400 for an invalid protocol override', async () => {
      const res = await request(app)
        .post('/orders')
        .send({ ...validOrderInput, protocol: 'not-a-protocol' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/protocol/);
    });
  });

  describe('GET /orders/:id', () => {
    it('returns a previously created order', async () => {
      const created = await request(app).post('/orders').send(validOrderInput);

      const res = await request(app).get(`/orders/${created.body.id}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(created.body.id);
    });

    it('returns 404 for an unknown order id', async () => {
      const res = await request(app).get('/orders/order_unknown');

      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/order_unknown/);
    });
  });

  describe('GET /orders', () => {
    it('filters by lab and status', async () => {
      await request(app).post('/orders').send(validOrderInput);
      await request(app)
        .post('/orders')
        .send({ ...validOrderInput, idempotencyKey: 'idem_2' });

      const all = await request(app).get('/orders');
      expect(all.body).toHaveLength(2);

      const filtered = await request(app).get('/orders').query({ labId: 'lab_quest', status: 'accepted' });
      expect(filtered.body).toHaveLength(2);

      const noMatch = await request(app).get('/orders').query({ status: 'draft' });
      expect(noMatch.body).toHaveLength(0);
    });

    it('returns 400 for an invalid status filter', async () => {
      const res = await request(app).get('/orders').query({ status: 'not-a-status' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/status/);
    });
  });

  describe('POST /orders/:id/cancel', () => {
    it('cancels an order', async () => {
      const created = await request(app).post('/orders').send(validOrderInput);

      const res = await request(app).post(`/orders/${created.body.id}/cancel`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('cancelled');
    });

    it('returns 409 when cancelling an already-cancelled order', async () => {
      const created = await request(app).post('/orders').send(validOrderInput);
      await request(app).post(`/orders/${created.body.id}/cancel`);

      const res = await request(app).post(`/orders/${created.body.id}/cancel`);

      expect(res.status).toBe(409);
    });

    it('returns 404 for an unknown order id', async () => {
      const res = await request(app).post('/orders/order_unknown/cancel');

      expect(res.status).toBe(404);
    });
  });

  it('returns 404 for an unmatched route', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
  });
});
