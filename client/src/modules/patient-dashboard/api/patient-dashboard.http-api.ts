import { apiGet } from '@/shared/api/client';
import type { BiomarkerHistoryEntry, Patient } from '../domain/patient-dashboard.types';
import type { PatientApi } from './patient-dashboard.api';

const GENERIC_ERROR_MESSAGE =
  'Unable to load your results right now — please try again or contact your care team.';

/**
 * Real backend implementation of `PatientApi`, hitting the server's
 * `/patients` endpoints via the shared `apiGet` client. Failures are
 * normalized to a single calm, patient-facing message rather than surfacing
 * the server's raw error body — `DashboardError` renders whatever message
 * this throws verbatim.
 */
export const httpPatientApi: PatientApi = {
  getPatient(patientId) {
    return apiGet<Patient>(`/patients/${patientId}`, GENERIC_ERROR_MESSAGE);
  },

  getBiomarkerHistory(patientId) {
    return apiGet<BiomarkerHistoryEntry[]>(`/patients/${patientId}/biomarkers`, GENERIC_ERROR_MESSAGE);
  },
};
