import type { PatientApi } from './patient-dashboard.api';
import { MOCK_BIOMARKER_HISTORY, MOCK_PATIENT } from './patient-dashboard.mock-data';

const MOCK_LATENCY_MS = 350;

function delay<T>(value: T, ms = MOCK_LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

/**
 * Stands in for the real backend today. `patient-dashboard.http-api.ts`
 * implements this same interface against `GET /patients/:id/biomarkers` —
 * a drop-in replacement, nothing above this module would change. See
 * CLAUDE.md's "Data source" section.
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
