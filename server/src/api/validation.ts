import type { LabProtocol } from '../models/lab.js';
import { HttpError } from './httpError.js';

const LAB_PROTOCOLS: readonly LabProtocol[] = ['HL7', 'FHIR'];

export function requireString(value: unknown, field: string): asserts value is string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new HttpError(400, `${field} is required`);
  }
}

export function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string' || value.length === 0) {
    throw new HttpError(400, `${field} must be a string`);
  }
  return value;
}

export function requireDefined<T>(value: T | undefined, field: string): asserts value is T {
  if (value === undefined) {
    throw new HttpError(400, `${field} is required`);
  }
}

/** Validates an optional protocol override — shared by /orders and /results/webhook, both of which let a caller override a lab's default protocol. */
export function optionalProtocol(value: unknown, field: string): LabProtocol | undefined {
  const protocol = optionalString(value, field);
  if (protocol === undefined) {
    return undefined;
  }
  if (!LAB_PROTOCOLS.includes(protocol as LabProtocol)) {
    throw new HttpError(400, `${field} must be one of: ${LAB_PROTOCOLS.join(', ')}`);
  }
  return protocol as LabProtocol;
}
