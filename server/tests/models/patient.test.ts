import { describe, expect, it } from 'vitest';
import { createPatient } from '../../src/models/patient.js';

const validInput = {
  id: 'pat_ada',
  firstName: 'Ada',
  lastName: 'Lovelace',
  dateOfBirth: '1990-05-14',
  email: 'ada@example.com',
};

describe('createPatient', () => {
  it('constructs a Patient from valid input', () => {
    expect(createPatient(validInput)).toEqual(validInput);
  });

  it('includes phone only when provided', () => {
    const patient = createPatient({ ...validInput, phone: '555-0100' });

    expect(patient.phone).toBe('555-0100');
  });

  it('throws when id is missing', () => {
    expect(() => createPatient({ ...validInput, id: '' })).toThrow(/id/);
  });

  it('throws when firstName is missing', () => {
    expect(() => createPatient({ ...validInput, firstName: '' })).toThrow(/firstName/);
  });

  it('throws when lastName is missing', () => {
    expect(() => createPatient({ ...validInput, lastName: '' })).toThrow(/lastName/);
  });

  it('throws when dateOfBirth is malformed', () => {
    expect(() => createPatient({ ...validInput, dateOfBirth: '05/14/1990' })).toThrow(
      /dateOfBirth/,
    );
  });

  it('throws when dateOfBirth is not a real date', () => {
    expect(() => createPatient({ ...validInput, dateOfBirth: '1990-13-40' })).toThrow(
      /dateOfBirth/,
    );
  });

  it('throws when email is malformed', () => {
    expect(() => createPatient({ ...validInput, email: 'not-an-email' })).toThrow(/email/);
  });
});
