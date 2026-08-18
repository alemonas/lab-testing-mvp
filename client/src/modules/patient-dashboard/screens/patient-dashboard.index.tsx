import { mockPatientApi } from '../api/patient-dashboard.mock-api';
import type { PatientApi } from '../api/patient-dashboard.api';
import { ACTIVE_PATIENT_ID } from '@/shared/config';
import { usePatientDashboard } from '../hooks/use-patient-dashboard';
import { getLatestReportedAt } from '../lib/recent-results';
import { PatientHeader } from '../components/patient-header';
import { DashboardError } from '../components/patient-dashboard-error';
import { DashboardSkeleton } from '../components/patient-dashboard-skeleton';
import { TrendChart } from '../features/trend-chart/trend-chart';
import { RecentResultsGrid } from '../features/recent-results/recent-results-grid';
import { AiSuggestionCard } from '../features/ai-suggestion/ai-suggestion-card';

interface PatientDashboardScreenProps {
  api?: PatientApi;
}

export default function PatientDashboardScreen({ api = mockPatientApi }: PatientDashboardScreenProps = {}) {
  const state = usePatientDashboard(ACTIVE_PATIENT_ID, api);

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6">
      {state.status === 'loading' && <DashboardSkeleton />}
      {state.status === 'error' && <DashboardError message={state.message} />}
      {state.status === 'ready' && (
        <>
          <PatientHeader
            patient={state.data.patient}
            lastUpdated={getLatestReportedAt(state.data.biomarkerHistory)}
          />
          <TrendChart entries={state.data.biomarkerHistory} />
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Recent results</h2>
            <RecentResultsGrid results={state.data.recentResults} />
          </section>
          <AiSuggestionCard suggestion={state.data.aiSuggestion} />
        </>
      )}
    </div>
  );
}
