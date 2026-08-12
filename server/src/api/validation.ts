import { HttpError } from './httpError.js';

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
