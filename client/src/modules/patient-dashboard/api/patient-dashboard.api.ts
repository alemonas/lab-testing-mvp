import type { BiomarkerHistoryEntry, Patient } from '../domain/patient-dashboard.types';

export interface PatientApi {
  getPatient(patientId: string): Promise<Patient>;
  getBiomarkerHistory(patientId: string): Promise<BiomarkerHistoryEntry[]>;
}
