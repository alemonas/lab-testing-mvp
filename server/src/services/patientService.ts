import type { ReferenceRange } from '../models/biomarker.js';
import type { JsonDataStore } from '../data/jsonDataStore.js';
import type { LabResult } from '../models/labResult.js';
import type { Patient } from '../models/patient.js';

export interface BiomarkerHistoryPoint {
  labResultId: string;
  value: number;
  unit: string;
  referenceRange: ReferenceRange;
  reportedAt: string;
}

export interface BiomarkerHistoryEntry {
  biomarkerId: string;
  name: string;
  /** Chronologically ascending (oldest first) — plot order for a trend chart. */
  points: BiomarkerHistoryPoint[];
}

/**
 * Read-optimized queries over patient data. getBiomarkerHistory groups a
 * patient's LabResult readings by biomarker and orders each series
 * chronologically — the shape the frontend's trend chart consumes directly,
 * rather than making the frontend reassemble it from raw LabResult docs.
 */
export class PatientService {
  constructor(private readonly dataStore: JsonDataStore) {}

  async getPatient(patientId: string): Promise<Patient> {
    const patient = await this.dataStore.getDoc<Patient>('patients', patientId);
    if (!patient) {
      throw new Error(`No Patient found for id "${patientId}"`);
    }
    return patient;
  }

  async getBiomarkerHistory(patientId: string): Promise<BiomarkerHistoryEntry[]> {
    const patient = await this.dataStore.getDoc<Patient>('patients', patientId);
    if (!patient) {
      throw new Error(`No Patient found for id "${patientId}"`);
    }

    const results = await this.dataStore.query<LabResult>(
      'labResults',
      (result) => result.patientId === patientId,
    );

    const byBiomarker = new Map<string, BiomarkerHistoryEntry>();
    for (const result of results) {
      for (const reading of result.readings) {
        let entry = byBiomarker.get(reading.biomarkerId);
        if (!entry) {
          entry = { biomarkerId: reading.biomarkerId, name: reading.name, points: [] };
          byBiomarker.set(reading.biomarkerId, entry);
        }
        entry.points.push({
          labResultId: result.id,
          value: reading.value,
          unit: reading.unit,
          referenceRange: reading.referenceRange,
          reportedAt: result.reportedAt,
        });
      }
    }

    const entries = [...byBiomarker.values()];
    for (const entry of entries) {
      entry.points.sort((a, b) => a.reportedAt.localeCompare(b.reportedAt));
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));

    return entries;
  }
}
