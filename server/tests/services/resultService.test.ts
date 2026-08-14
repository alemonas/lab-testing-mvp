import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdapterFactory } from '../../src/adapters/adapterFactory.js';
import { JsonDataStore } from '../../src/data/jsonDataStore.js';
import { LabOrder, type LabOrderRecord } from '../../src/models/labOrder.js';
import type { TestPanel } from '../../src/models/testPanel.js';
import { ResultService } from '../../src/services/resultService.js';

const testPanel: TestPanel = {
  id: 'panel_longevity',
  name: 'Longevity Baseline',
  biomarkers: [
    { id: 'bm_ldl', name: 'LDL Cholesterol', unit: 'mg/dL', referenceRange: { low: 0, high: 100 } },
  ],
};

function buildAcceptedOrder(externalOrderId: string, protocol: 'HL7' | 'FHIR' = 'HL7'): LabOrder {
  const order = new LabOrder({
    id: 'order_1',
    patientId: 'pat_1',
    labId: 'lab_quest',
    idempotencyKey: 'idem_1',
    panelSnapshot: testPanel,
    protocol,
  });
  order.submit();
  order.accept(externalOrderId);
  return order;
}

/** Builds a fixture ORU^R01-shaped payload as Quest's system would send it back. */
function buildOruR01Fixture(order: LabOrder, externalOrderId: string): string {
  const segments = [
    'MSH|^~\\&|QUEST|QUEST_LAB|LABRX|LABRX_LAB|2026-08-12T00:00:00.000Z||ORU^R01|msg_1|P|2.3',
    `PID|1||${order.patientId}`,
    `OBR|1|${order.id}|${externalOrderId}|${testPanel.id}^${testPanel.name}|${order.labId}`,
    'OBX|1|NM|bm_ldl^LDL Cholesterol||85|mg/dL|0-100|||F',
  ];
  return segments.join('\r');
}

/** Builds a fixture FHIR Bundle payload, for a lab that's using a FHIR override rather than its HL7 default. */
function buildFhirResultBundle(order: LabOrder, externalOrderId: string): unknown {
  return {
    resourceType: 'Bundle',
    type: 'collection',
    entry: [
      {
        resource: {
          resourceType: 'DiagnosticReport',
          basedOn: [{ reference: `ServiceRequest/${order.id}` }],
          identifier: [{ value: externalOrderId }],
          subject: { reference: `Patient/${order.patientId}` },
          performer: [{ reference: `Organization/${order.labId}` }],
          effectiveDateTime: '2026-08-12T00:00:00.000Z',
        },
      },
      {
        resource: {
          resourceType: 'Observation',
          code: { coding: [{ code: 'bm_ldl', display: 'LDL Cholesterol' }] },
          valueQuantity: { value: 85, unit: 'mg/dL' },
          referenceRange: [{ low: { value: 0 }, high: { value: 100 } }],
        },
      },
    ],
  };
}

describe('ResultService', () => {
  let dir: string;
  let dataStore: JsonDataStore;
  let service: ResultService;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'labrx-result-service-'));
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
    service = new ResultService(dataStore, new AdapterFactory(dataStore));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  describe('receiveResult', () => {
    it('parses the payload, matches it to the order by externalOrderId, and transitions the order to resulted', async () => {
      const order = buildAcceptedOrder('QST-TEST1234');
      await dataStore.setDoc('labOrders', order.id, order);
      const payload = buildOruR01Fixture(order, 'QST-TEST1234');

      const result = await service.receiveResult('lab_quest', payload);

      expect(result.labOrderId).toBe(order.id);
      expect(result.externalOrderId).toBe('QST-TEST1234');
      expect(result.readings).toHaveLength(1);

      const storedOrder = await dataStore.getDoc<LabOrderRecord>('labOrders', order.id);
      expect(storedOrder?.status).toBe('resulted');
      expect(storedOrder?.labResultId).toBe(result.id);

      const storedResult = await dataStore.getDoc('labResults', result.id);
      expect(storedResult).toEqual(result);
    });

    it('is idempotent — a retried payload for an already-resulted order returns the stored result', async () => {
      const order = buildAcceptedOrder('QST-TEST1234');
      await dataStore.setDoc('labOrders', order.id, order);
      const payload = buildOruR01Fixture(order, 'QST-TEST1234');

      const first = await service.receiveResult('lab_quest', payload);
      const second = await service.receiveResult('lab_quest', payload);

      expect(second.id).toBe(first.id);

      const allResults = await dataStore.getCollection('labResults');
      expect(Object.keys(allResults)).toHaveLength(1);
    });

    it('throws when no LabOrder matches the externalOrderId in the payload', async () => {
      const order = buildAcceptedOrder('QST-TEST1234');
      await dataStore.setDoc('labOrders', order.id, order);
      const payload = buildOruR01Fixture(order, 'QST-UNMATCHED');

      await expect(service.receiveResult('lab_quest', payload)).rejects.toThrow(/QST-UNMATCHED/);
    });

    it('throws for an unknown labId', async () => {
      const order = buildAcceptedOrder('QST-TEST1234');
      const payload = buildOruR01Fixture(order, 'QST-TEST1234');

      await expect(service.receiveResult('lab_unknown', payload)).rejects.toThrow(/lab_unknown/);
    });

    it('uses an explicit protocol override instead of the lab default, so one lab can support results shaped by more than one protocol', async () => {
      // lab_quest is registered as HL7, but this order used a FHIR override.
      const order = buildAcceptedOrder('LC-TEST1234', 'FHIR');
      await dataStore.setDoc('labOrders', order.id, order);
      const bundle = buildFhirResultBundle(order, 'LC-TEST1234');

      const result = await service.receiveResult('lab_quest', bundle, 'FHIR');

      expect(result.labOrderId).toBe(order.id);
      expect(result.externalOrderId).toBe('LC-TEST1234');

      const storedOrder = await dataStore.getDoc<LabOrderRecord>('labOrders', order.id);
      expect(storedOrder?.status).toBe('resulted');
    });
  });
});
