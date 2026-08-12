import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdapterFactory } from '../../src/adapters/adapterFactory.js';
import { QuestAdapter } from '../../src/adapters/questAdapter.js';
import { JsonDataStore } from '../../src/data/jsonDataStore.js';
import type { LabOrderRecord } from '../../src/models/labOrder.js';
import type { TestPanel } from '../../src/models/testPanel.js';
import { LabOrderService } from '../../src/services/labOrderService.js';

const testPanel: TestPanel = {
  id: 'panel_longevity',
  name: 'Longevity Baseline',
  biomarkers: [
    { id: 'bm_ldl', name: 'LDL Cholesterol', unit: 'mg/dL', referenceRange: { low: 0, high: 100 } },
  ],
};

const draftInput = {
  patientId: 'pat_1',
  labId: 'lab_quest',
  testPanelId: testPanel.id,
  idempotencyKey: 'idem_1',
};

describe('LabOrderService', () => {
  let dir: string;
  let dataStore: JsonDataStore;
  let service: LabOrderService;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'readyrx-lab-order-service-'));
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
    service = new LabOrderService(dataStore, new AdapterFactory(dataStore));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(dir, { recursive: true, force: true });
  });

  describe('createDraft', () => {
    it('creates a draft order snapshotting the panel', async () => {
      const order = await service.createDraft(draftInput);

      expect(order.status).toBe('draft');
      expect(order.panelSnapshot).toEqual(testPanel);

      const stored = await dataStore.getDoc('labOrders', order.id);
      expect(stored).toBeDefined();
    });

    it('is idempotent by idempotencyKey — does not create a duplicate order', async () => {
      const first = await service.createDraft(draftInput);
      const second = await service.createDraft(draftInput);

      expect(second.id).toBe(first.id);

      const allOrders = await dataStore.getCollection('labOrders');
      expect(Object.keys(allOrders)).toHaveLength(1);
    });

    it('throws when the TestPanel does not exist', async () => {
      await expect(
        service.createDraft({ ...draftInput, testPanelId: 'panel_unknown' }),
      ).rejects.toThrow(/panel_unknown/);
    });
  });

  describe('submit', () => {
    it('submits via the adapter and transitions the order to accepted', async () => {
      const submitOrderSpy = vi
        .spyOn(QuestAdapter.prototype, 'submitOrder')
        .mockResolvedValue({ externalOrderId: 'QST-TEST1234', rawMessage: 'raw' });

      const draft = await service.createDraft(draftInput);
      const submitted = await service.submit(draft.id);

      expect(submitOrderSpy).toHaveBeenCalledTimes(1);
      expect(submitted.status).toBe('accepted');
      expect(submitted.externalOrderId).toBe('QST-TEST1234');

      const stored = await dataStore.getDoc<LabOrderRecord>('labOrders', draft.id);
      expect(stored?.status).toBe('accepted');
    });

    it('is idempotent — retrying submit does not call the adapter again', async () => {
      const submitOrderSpy = vi
        .spyOn(QuestAdapter.prototype, 'submitOrder')
        .mockResolvedValue({ externalOrderId: 'QST-TEST1234', rawMessage: 'raw' });

      const draft = await service.createDraft(draftInput);
      const first = await service.submit(draft.id);
      const second = await service.submit(draft.id);

      expect(submitOrderSpy).toHaveBeenCalledTimes(1);
      expect(second.status).toBe('accepted');
      expect(second.externalOrderId).toBe(first.externalOrderId);
    });

    it('throws for an unknown order id', async () => {
      await expect(service.submit('order_unknown')).rejects.toThrow(/order_unknown/);
    });
  });

  describe('cancel', () => {
    it('cancels a draft order', async () => {
      const draft = await service.createDraft(draftInput);
      const cancelled = await service.cancel(draft.id);

      expect(cancelled.status).toBe('cancelled');

      const stored = await dataStore.getDoc<LabOrderRecord>('labOrders', draft.id);
      expect(stored?.status).toBe('cancelled');
    });

    it('throws for an unknown order id', async () => {
      await expect(service.cancel('order_unknown')).rejects.toThrow(/order_unknown/);
    });
  });
});
