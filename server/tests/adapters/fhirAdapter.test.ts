import { describe, expect, it } from 'vitest';
import { FhirAdapter } from '../../src/adapters/fhirAdapter.js';
import { LabOrder } from '../../src/models/labOrder.js';
import type { TestPanel } from '../../src/models/testPanel.js';

const panelSnapshot: TestPanel = {
  id: 'panel_metabolic',
  name: 'Basic Metabolic Panel',
  biomarkers: [
    { id: 'bm_glucose', name: 'Glucose', unit: 'mg/dL', referenceRange: { low: 70, high: 99 } },
    { id: 'bm_sodium', name: 'Sodium', unit: 'mmol/L', referenceRange: { low: 136, high: 145 } },
  ],
};

function buildOrder(): LabOrder {
  return new LabOrder({
    id: 'order_1',
    patientId: 'pat_ada',
    labId: 'lab_labcorp',
    idempotencyKey: 'idem_1',
    panelSnapshot,
    protocol: 'FHIR',
  });
}

/** Builds a fixture FHIR Bundle as a FHIR lab's system would send it back, referencing the id it assigned on submission. */
function buildResultBundle(order: LabOrder, externalOrderId: string): unknown {
  return {
    resourceType: 'Bundle',
    type: 'collection',
    entry: [
      {
        resource: {
          resourceType: 'DiagnosticReport',
          id: externalOrderId,
          basedOn: [{ reference: `ServiceRequest/${order.id}` }],
          identifier: [{ system: 'https://labcorp.com/orders', value: externalOrderId }],
          subject: { reference: `Patient/${order.patientId}` },
          performer: [{ reference: `Organization/${order.labId}` }],
          effectiveDateTime: '2026-08-12T00:00:00.000Z',
          result: [{ reference: 'Observation/bm_glucose' }, { reference: 'Observation/bm_sodium' }],
        },
      },
      {
        resource: {
          resourceType: 'Observation',
          id: 'bm_glucose',
          code: { coding: [{ code: 'bm_glucose', display: 'Glucose' }] },
          valueQuantity: { value: 88, unit: 'mg/dL' },
          referenceRange: [{ low: { value: 70 }, high: { value: 99 } }],
        },
      },
      {
        resource: {
          resourceType: 'Observation',
          id: 'bm_sodium',
          code: { coding: [{ code: 'bm_sodium', display: 'Sodium' }] },
          valueQuantity: { value: 140, unit: 'mmol/L' },
          referenceRange: [{ low: { value: 136 }, high: { value: 145 } }],
        },
      },
    ],
  };
}

describe('FhirAdapter', () => {
  describe('submitOrder', () => {
    it('returns a simulated external id and a FHIR ServiceRequest raw message', async () => {
      const adapter = new FhirAdapter();
      const order = buildOrder();

      const result = await adapter.submitOrder(order);

      expect(result.externalOrderId).toMatch(/^LC-[0-9A-F]{8}$/);
      const parsed: unknown = JSON.parse(result.rawMessage);
      expect(parsed).toMatchObject({
        resourceType: 'ServiceRequest',
        id: order.id,
        subject: { reference: `Patient/${order.patientId}` },
        performer: [{ reference: `Organization/${order.labId}` }],
      });
    });
  });

  describe('parseResult', () => {
    it('round-trips a submitted order into a matching LabResult', async () => {
      const adapter = new FhirAdapter();
      const order = buildOrder();

      const submission = await adapter.submitOrder(order);
      const bundle = buildResultBundle(order, submission.externalOrderId);

      const result = adapter.parseResult(bundle);

      expect(result.labOrderId).toBe(order.id);
      expect(result.externalOrderId).toBe(submission.externalOrderId);
      expect(result.patientId).toBe(order.patientId);
      expect(result.labId).toBe(order.labId);
      expect(result.readings).toEqual([
        {
          biomarkerId: 'bm_glucose',
          name: 'Glucose',
          value: 88,
          unit: 'mg/dL',
          referenceRange: { low: 70, high: 99 },
        },
        {
          biomarkerId: 'bm_sodium',
          name: 'Sodium',
          value: 140,
          unit: 'mmol/L',
          referenceRange: { low: 136, high: 145 },
        },
      ]);
    });

    it('throws for a non-Bundle payload', () => {
      const adapter = new FhirAdapter();
      expect(() => adapter.parseResult({ resourceType: 'Patient' })).toThrow(/FHIR Bundle/);
    });

    it('throws when the Bundle is missing a DiagnosticReport or Observations', () => {
      const adapter = new FhirAdapter();
      const bundle = { resourceType: 'Bundle', type: 'collection', entry: [] };

      expect(() => adapter.parseResult(bundle)).toThrow(/DiagnosticReport or Observation/);
    });

    it('throws when an Observation is missing a value or reference range', () => {
      const adapter = new FhirAdapter();
      const order = buildOrder();
      const bundle = {
        resourceType: 'Bundle',
        type: 'collection',
        entry: [
          {
            resource: {
              resourceType: 'DiagnosticReport',
              basedOn: [{ reference: `ServiceRequest/${order.id}` }],
              identifier: [{ value: 'LC-12345678' }],
              subject: { reference: `Patient/${order.patientId}` },
              performer: [{ reference: `Organization/${order.labId}` }],
            },
          },
          {
            resource: {
              resourceType: 'Observation',
              code: { coding: [{ code: 'bm_glucose', display: 'Glucose' }] },
              valueQuantity: { value: 88, unit: 'mg/dL' },
            },
          },
        ],
      };

      expect(() => adapter.parseResult(bundle)).toThrow(/missing a value or reference range/);
    });
  });
});
