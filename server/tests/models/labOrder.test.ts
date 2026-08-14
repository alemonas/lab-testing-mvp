import { beforeEach, describe, expect, it } from 'vitest';
import { LabOrder } from '../../src/models/labOrder.js';
import type { TestPanel } from '../../src/models/testPanel.js';

const panelSnapshot: TestPanel = {
  id: 'panel_longevity',
  name: 'Longevity Baseline',
  biomarkers: [{ id: 'bm_ldl', name: 'LDL Cholesterol', unit: 'mg/dL', referenceRange: { low: 0, high: 100 } }],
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

describe('LabOrder construction', () => {
  it('starts in draft status with the given fields and a snapshot', () => {
    const order = buildOrder();

    expect(order.status).toBe('draft');
    expect(order.panelSnapshot).toBe(panelSnapshot);
    expect(order.protocol).toBe('HL7');
    expect(order.idempotencyKey).toBe('idem_1');
    expect(order.createdAt).toEqual(expect.any(String));
  });

  it.each([
    ['id', { id: '' }],
    ['patientId', { patientId: '' }],
    ['labId', { labId: '' }],
    ['idempotencyKey', { idempotencyKey: '' }],
    ['protocol', { protocol: undefined }],
  ])('throws when %s is missing', (field, override) => {
    expect(
      () =>
        new LabOrder({
          id: 'order_1',
          patientId: 'pat_ada',
          labId: 'lab_quest',
          idempotencyKey: 'idem_1',
          panelSnapshot,
          protocol: 'HL7',
          ...override,
        }),
    ).toThrow(new RegExp(field));
  });

  it('throws when panelSnapshot is missing', () => {
    expect(
      () =>
        new LabOrder({
          id: 'order_1',
          patientId: 'pat_ada',
          labId: 'lab_quest',
          idempotencyKey: 'idem_1',
          panelSnapshot: undefined as unknown as TestPanel,
          protocol: 'HL7',
        }),
    ).toThrow(/panelSnapshot/);
  });
});

describe('LabOrder valid transitions', () => {
  let order: LabOrder;

  beforeEach(() => {
    order = buildOrder();
  });

  it('submit(): draft -> submitted', () => {
    order.submit();

    expect(order.status).toBe('submitted');
    expect(order.submittedAt).toEqual(expect.any(String));
  });

  it('accept(): submitted -> accepted, recording the external order id', () => {
    order.submit();
    order.accept('acc_123');

    expect(order.status).toBe('accepted');
    expect(order.acceptedAt).toEqual(expect.any(String));
    expect(order.externalOrderId).toBe('acc_123');
  });

  it('receiveResult(): accepted -> resulted, recording the result id', () => {
    order.submit();
    order.accept('acc_123');
    order.receiveResult({ id: 'result_1' });

    expect(order.status).toBe('resulted');
    expect(order.resultedAt).toEqual(expect.any(String));
    expect(order.labResultId).toBe('result_1');
  });

  it.each([
    ['draft', (o: LabOrder) => o],
    ['submitted', (o: LabOrder) => (o.submit(), o)],
    ['accepted', (o: LabOrder) => (o.submit(), o.accept('acc_123'), o)],
  ])('cancel(): %s -> cancelled', (_status, arrange) => {
    arrange(order);
    order.cancel();

    expect(order.status).toBe('cancelled');
    expect(order.cancelledAt).toEqual(expect.any(String));
  });
});

describe('LabOrder invalid transitions', () => {
  let order: LabOrder;

  beforeEach(() => {
    order = buildOrder();
  });

  it('submit() rejects when not draft', () => {
    order.submit();

    expect(() => order.submit()).toThrow(/Cannot submit/);
  });

  it('accept() rejects when not submitted', () => {
    expect(() => order.accept('acc_123')).toThrow(/Cannot accept/);
  });

  it('accept() rejects an empty externalOrderId', () => {
    order.submit();

    expect(() => order.accept('')).toThrow(/externalOrderId/);
  });

  it('receiveResult() rejects when not accepted', () => {
    order.submit();

    expect(() => order.receiveResult({ id: 'result_1' })).toThrow(/Cannot receiveResult/);
  });

  it('cancel() rejects when already resulted', () => {
    order.submit();
    order.accept('acc_123');
    order.receiveResult({ id: 'result_1' });

    expect(() => order.cancel()).toThrow(/Cannot cancel/);
  });

  it('cancel() rejects when already cancelled', () => {
    order.cancel();

    expect(() => order.cancel()).toThrow(/Cannot cancel/);
  });
});
