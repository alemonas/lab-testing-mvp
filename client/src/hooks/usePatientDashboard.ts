import { useEffect, useState } from 'react';
import type { BiomarkerHistoryEntry, Patient } from '../api/types';
import { mockPatientApi, type PatientApi } from '../api/patientApi';
import { getAiSuggestion, type AiSuggestion } from '../lib/aiSuggestion';
import { getRecentResults, type RecentResult } from '../lib/recentResults';

export interface PatientDashboardData {
  patient: Patient;
  biomarkerHistory: BiomarkerHistoryEntry[];
  recentResults: RecentResult[];
  aiSuggestion: AiSuggestion;
}

export type PatientDashboardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: PatientDashboardData };

/**
 * Loads a patient's biomarker history and derives the recent-results and AI
 * suggestion view models from it. `api` defaults to the mock implementation
 * but accepts any PatientApi — swapping to a real backend later means
 * passing a different implementation here, not rewriting this hook.
 */
export function usePatientDashboard(
  patientId: string,
  api: PatientApi = mockPatientApi,
): PatientDashboardState {
  const [state, setState] = useState<PatientDashboardState>({ status: 'loading' });

  // patientId is a stable app-level constant in this build (see config.ts —
  // no patient selector), so there's no case where this effect re-runs with
  // a different id and needs to reset an already-`ready` state back to
  // `loading`. If that changes later, the fetch should be keyed by
  // `patientId` from the parent instead of resetting state here.
  useEffect(() => {
    let cancelled = false;

    Promise.all([api.getPatient(patientId), api.getBiomarkerHistory(patientId)])
      .then(([patient, biomarkerHistory]) => {
        if (cancelled) return;
        const recentResults = getRecentResults(biomarkerHistory);
        setState({
          status: 'ready',
          data: {
            patient,
            biomarkerHistory,
            recentResults,
            aiSuggestion: getAiSuggestion(recentResults),
          },
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : 'Failed to load patient data.';
        setState({ status: 'error', message });
      });

    return () => {
      cancelled = true;
    };
  }, [patientId, api]);

  return state;
}
