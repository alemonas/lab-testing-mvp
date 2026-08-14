import { describe, expect, it } from 'vitest';
import { Hl7Adapter } from '../../src/adapters/hl7Adapter.js';
import { LabOrder } from '../../src/models/labOrder.js';
import type { TestPanel } from '../../src/models/testPanel.js';

const panelSnapshot: TestPanel = {
  id: 'panel_longevity',
  name: 'Longevity Baseline',
  biomarkers: [
    { id: 'bm_ldl', name: 'LDL Cholesterol', unit: 'mg/dL', referenceRange: { low: 0, high: 100 } },
    { id: 'bm_hdl', name: 'HDL Cholesterol', unit: 'mg/dL', referenceRange: { low: 40, high: 60 } },
  ],
};

function buildOrder(): LabOrder {
  return new LabOrder({
    id: 'order_1',
    patientId: 'pat_ada',
    labId: 'lab_quest',
    idempotencyKey: 'idem_1',
    panelSnapshot,
    protocol: 'HL7',
  });
}

/** Builds a fixture ORU^R01-shaped payload as an HL7 lab's system would send it back, referencing the accession number it assigned on submission. */
function buildOruR01Fixture(order: LabOrder, externalOrderId: string): string {
  const segments = [
    'MSH|^~\\&|QUEST|QUEST_LAB|LABRX|LABRX_LAB|2026-08-12T00:00:00.000Z||ORU^R01|msg_1|P|2.3',
    `PID|1||${order.patientId}`,
    `OBR|1|${order.id}|${externalOrderId}|${panelSnapshot.id}^${panelSnapshot.name}|${order.labId}`,
    'OBX|1|NM|bm_ldl^LDL Cholesterol||85|mg/dL|0-100|||F',
    'OBX|2|NM|bm_hdl^HDL Cholesterol||52|mg/dL|40-60|||F',
  ];
  return segments.join('\r');
}

describe('Hl7Adapter', () => {
  describe('submitOrder', () => {
    it('returns a simulated accession number and an ORM^O01-shaped raw message', async () => {
      const adapter = new Hl7Adapter();
      const order = buildOrder();

      const result = await adapter.submitOrder(order);

      expect(result.externalOrderId).toMatch(/^QST-[0-9A-F]{8}$/);
      expect(result.rawMessage).toContain('MSH|');
      expect(result.rawMessage).toContain('ORM^O01');
      expect(result.rawMessage).toContain(`OBR|1|${order.id}`);
    });

    it('addresses the message to the order\'s own lab, not a hardcoded facility', async () => {
      const adapter = new Hl7Adapter();
      const order = buildOrder();

      const result = await adapter.submitOrder(order);

      expect(result.rawMessage).toContain(`|${order.labId.toUpperCase()}|`);
    });
  });

  describe('parseResult', () => {
    it('round-trips a submitted order into a matching LabResult', async () => {
      const adapter = new Hl7Adapter();
      const order = buildOrder();

      const submission = await adapter.submitOrder(order);
      const fixture = buildOruR01Fixture(order, submission.externalOrderId);

      const result = adapter.parseResult(fixture);

      expect(result.labOrderId).toBe(order.id);
      expect(result.externalOrderId).toBe(submission.externalOrderId);
      expect(result.patientId).toBe(order.patientId);
      expect(result.labId).toBe(order.labId);
      expect(result.readings).toEqual([
        {
          biomarkerId: 'bm_ldl',
          name: 'LDL Cholesterol',
          value: 85,
          unit: 'mg/dL',
          referenceRange: { low: 0, high: 100 },
        },
        {
          biomarkerId: 'bm_hdl',
          name: 'HDL Cholesterol',
          value: 52,
          unit: 'mg/dL',
          referenceRange: { low: 40, high: 60 },
        },
      ]);
    });

    it('throws for a non-string payload', () => {
      const adapter = new Hl7Adapter();
      expect(() => adapter.parseResult({ not: 'a string' })).toThrow(/string payload/);
    });

    it('throws when required segments are missing', () => {
      const adapter = new Hl7Adapter();
      const payload = 'MSH|^~\\&|QUEST|QUEST_LAB|LABRX|LABRX_LAB|2026-08-12||ORU^R01|msg_1|P|2.3';

      expect(() => adapter.parseResult(payload)).toThrow(/PID, OBR, or OBX/);
    });

    it('throws when an OBX segment has a malformed reference range', () => {
      const adapter = new Hl7Adapter();
      const order = buildOrder();
      const segments = [
        'MSH|^~\\&|QUEST|QUEST_LAB|LABRX|LABRX_LAB|2026-08-12||ORU^R01|msg_1|P|2.3',
        `PID|1||${order.patientId}`,
        `OBR|1|${order.id}|QST-12345678|${panelSnapshot.id}^${panelSnapshot.name}|${order.labId}`,
        'OBX|1|NM|bm_ldl^LDL Cholesterol||85|mg/dL|not-a-range|||F',
      ];

      expect(() => adapter.parseResult(segments.join('\r'))).toThrow(/malformed reference range/);
    });
  });
});
