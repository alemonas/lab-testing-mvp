import type { ReferenceRange } from './biomarker.js';

/**
 * A single biomarker reading on a reported result. The reference range is
 * snapshotted here rather than looked up from the TestPanel catalog, so a
 * previously reported result keeps showing the range that was true when it
 * was reported, even if the catalog changes later.
 */
export interface BiomarkerReading {
  biomarkerId: string;
  name: string;
  value: number;
  unit: string;
  referenceRange: ReferenceRange;
}

/**
 * The reported-back result for a LabOrder. Embeds its bounded biomarker
 * readings and links back to the order via both the internal id and the
 * lab's own external order id (the latter is what an inbound lab callback
 * carries, so it's what idempotent matching keys off).
 */
export interface LabResult {
  id: string;
  labOrderId: string;
  externalOrderId: string;
  patientId: string;
  labId: string;
  readings: BiomarkerReading[];
  reportedAt: string;
}

export interface CreateLabResultInput {
  id: string;
  labOrderId: string;
  externalOrderId: string;
  patientId: string;
  labId: string;
  readings: BiomarkerReading[];
  /** Defaults to now; adapters pass the timestamp parsed out of the lab's payload when they have one. */
  reportedAt?: string;
}

/** Validates and constructs a LabResult. Throws on missing/malformed required fields. */
export function createLabResult(input: CreateLabResultInput): LabResult {
  if (!input.id) {
    throw new Error('LabResult requires an id');
  }
  if (!input.labOrderId) {
    throw new Error('LabResult requires a labOrderId');
  }
  if (!input.externalOrderId) {
    throw new Error('LabResult requires an externalOrderId');
  }
  if (!input.patientId) {
    throw new Error('LabResult requires a patientId');
  }
  if (!input.labId) {
    throw new Error('LabResult requires a labId');
  }
  if (input.readings.length === 0) {
    throw new Error('LabResult requires at least one reading');
  }

  const ids = new Set(input.readings.map((reading) => reading.biomarkerId));
  if (ids.size !== input.readings.length) {
    throw new Error('LabResult reading biomarkerIds must be unique');
  }

  for (const reading of input.readings) {
    validateReading(reading);
  }

  return {
    id: input.id,
    labOrderId: input.labOrderId,
    externalOrderId: input.externalOrderId,
    patientId: input.patientId,
    labId: input.labId,
    readings: input.readings,
    reportedAt: input.reportedAt ?? new Date().toISOString(),
  };
}

function validateReading(reading: BiomarkerReading): void {
  if (!reading.biomarkerId) {
    throw new Error('LabResult reading requires a biomarkerId');
  }
  if (!reading.name) {
    throw new Error(`LabResult reading "${reading.biomarkerId}" requires a name`);
  }
  if (!reading.unit) {
    throw new Error(`LabResult reading "${reading.biomarkerId}" requires a unit`);
  }
  if (!Number.isFinite(reading.value)) {
    throw new Error(`LabResult reading "${reading.biomarkerId}" requires a finite value`);
  }
  if (reading.referenceRange.low > reading.referenceRange.high) {
    throw new Error(`LabResult reading "${reading.biomarkerId}" has an invalid referenceRange`);
  }
}
