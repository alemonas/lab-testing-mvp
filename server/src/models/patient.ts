/**
 * Root entity referenced by id from LabOrder/LabResult (`patientId`) rather
 * than nested — flat top-level collection per the NoSQL modeling principles.
 */
export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  /** ISO 8601 date (e.g. "1990-05-14"). */
  dateOfBirth: string;
  email: string;
  phone?: string;
}

export interface CreatePatientInput {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string;
  phone?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Validates and constructs a Patient. Throws on missing/malformed required fields. */
export function createPatient(input: CreatePatientInput): Patient {
  // TODO: move validation to a separate function
  if (!input.id) {
    throw new Error('Patient requires an id');
  }
  if (!input.firstName) {
    throw new Error('Patient requires a firstName');
  }
  if (!input.lastName) {
    throw new Error('Patient requires a lastName');
  }
  if (!ISO_DATE_PATTERN.test(input.dateOfBirth) || Number.isNaN(Date.parse(input.dateOfBirth))) {
    throw new Error('Patient requires a valid dateOfBirth (YYYY-MM-DD)');
  }
  if (!EMAIL_PATTERN.test(input.email)) {
    throw new Error('Patient requires a valid email');
  }

  const patient: Patient = {
    id: input.id,
    firstName: input.firstName,
    lastName: input.lastName,
    dateOfBirth: input.dateOfBirth,
    email: input.email,
  };

  return input.phone ? { ...patient, phone: input.phone } : patient;
}
