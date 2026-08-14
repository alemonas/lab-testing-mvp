import type { BiomarkerHistoryEntry, Patient } from './types';
import type { PatientApi } from './patientApi';

const GENERIC_ERROR_MESSAGE =
  'Unable to load your results right now — please try again or contact your care team.';

async function fetchJson<T>(path: string): Promise<T> {
  const baseUrl = import.meta.env.VITE_API_URL;
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`);
  } catch (err) {
    console.error(`Request to ${path} failed:`, err);
    throw new Error(GENERIC_ERROR_MESSAGE, { cause: err });
  }

  if (!res.ok) {
    console.error(`Request to ${path} failed with status ${res.status}: ${await res.text()}`);
    throw new Error(GENERIC_ERROR_MESSAGE);
  }

  return res.json() as Promise<T>;
}

/**
 * Real backend implementation of `PatientApi`, hitting the server's
 * `/patients` endpoints. Failures are normalized to a single calm,
 * patient-facing message rather than surfacing the server's raw error body
 * (e.g. "No Patient found for id ...") — that's engineer-facing text, and
 * `DashboardError` renders whatever message this throws verbatim. The real
 * error is logged to the console for debugging.
 */
export const httpPatientApi: PatientApi = {
  getPatient(patientId) {
    return fetchJson<Patient>(`/patients/${patientId}`);
  },

  getBiomarkerHistory(patientId) {
    return fetchJson<BiomarkerHistoryEntry[]>(`/patients/${patientId}/biomarkers`);
  },
};
