import { describe, expect, it } from 'vitest';
import type { BiomarkerReading } from '../../src/models/labResult.js';
import { createLabResult } from '../../src/models/labResult.js';

const ldlReading: BiomarkerReading = {
  biomarkerId: 'bm_ldl',
  name: 'LDL Cholesterol',
  value: 95,
  unit: 'mg/dL',
  referenceRange: { low: 0, high: 100 },
};

const validInput = {
  id: 'result_1',
  labOrderId: 'order_1',
  externalOrderId: 'acc_123',
  patientId: 'pat_ada',
  labId: 'lab_quest',
  readings: [ldlReading],
};

describe('createLabResult', () => {
  it('constructs a LabResult from valid input, defaulting reportedAt to now', () => {
    const result = createLabResult(validInput);

    expect(result).toMatchObject(validInput);
    expect(result.reportedAt).toEqual(expect.any(String));
  });

  it('honors an explicit reportedAt', () => {
    const result = createLabResult({ ...validInput, reportedAt: '2026-01-01T00:00:00.000Z' });

    expect(result.reportedAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it.each(['id', 'labOrderId', 'externalOrderId', 'patientId', 'labId'] as const)(
    'throws when %s is missing',
    (field) => {
      expect(() => createLabResult({ ...validInput, [field]: '' })).toThrow(new RegExp(field));
    },
  );

  it('throws when readings is empty', () => {
    expect(() => createLabResult({ ...validInput, readings: [] })).toThrow(
      /at least one reading/,
    );
  });

  it('throws when reading biomarkerIds collide', () => {
    expect(() =>
      createLabResult({ ...validInput, readings: [ldlReading, ldlReading] }),
    ).toThrow(/unique/);
  });

  it('throws when a reading is missing a name', () => {
    expect(() =>
      createLabResult({ ...validInput, readings: [{ ...ldlReading, name: '' }] }),
    ).toThrow(/requires a name/);
  });

  it('throws when a reading is missing a unit', () => {
    expect(() =>
      createLabResult({ ...validInput, readings: [{ ...ldlReading, unit: '' }] }),
    ).toThrow(/requires a unit/);
  });

  it('throws when a reading value is not finite', () => {
    expect(() =>
      createLabResult({ ...validInput, readings: [{ ...ldlReading, value: NaN }] }),
    ).toThrow(/finite value/);
  });

  it('throws when a reading referenceRange is inverted', () => {
    expect(() =>
      createLabResult({
        ...validInput,
        readings: [{ ...ldlReading, referenceRange: { low: 100, high: 0 } }],
      }),
    ).toThrow(/invalid referenceRange/);
  });
});
