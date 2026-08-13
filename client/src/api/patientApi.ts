import type { BiomarkerHistoryEntry, Patient } from './types';
import { MOCK_BIOMARKER_HISTORY, MOCK_PATIENT } from './mockData';

export interface PatientApi {
  getPatient(patientId: string): Promise<Patient>;
  getBiomarkerHistory(patientId: string): Promise<BiomarkerHistoryEntry[]>;
}

const MOCK_LATENCY_MS = 350;

function delay<T>(value: T, ms = MOCK_LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

/**
 * Stands in for the real backend today. A future `httpPatientApi`
 * implementing this same interface against `GET /patients/:id/biomarkers`
 * (and a matching patient-detail endpoint) is a drop-in replacement —
 * nothing above this module would change. See CLAUDE.md's "Data source"
 * section.
 */
export const mockPatientApi: PatientApi = {
  getPatient(patientId) {
    if (patientId !== MOCK_PATIENT.id) {
      return Promise.reject(new Error(`No mocked patient for id "${patientId}"`));
    }
    return delay(MOCK_PATIENT);
  },

  getBiomarkerHistory(patientId) {
    if (patientId !== MOCK_PATIENT.id) {
      return Promise.reject(new Error(`No mocked biomarker history for id "${patientId}"`));
    }
    return delay(MOCK_BIOMARKER_HISTORY);
  },
};
