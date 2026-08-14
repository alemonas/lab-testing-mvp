import { mockPatientApi, type PatientApi } from './api/patientApi';
import { ACTIVE_PATIENT_ID } from './config';
import { usePatientDashboard } from './hooks/usePatientDashboard';
import { getLatestReportedAt } from './lib/recentResults';
import { TopNav } from './components/TopNav';
import { PatientHeader } from './components/PatientHeader';
import { TrendChart } from './components/TrendChart';
import { RecentResultsGrid } from './components/RecentResultsGrid';
import { AiSuggestionCard } from './components/AiSuggestionCard';
import { ComplianceFooter } from './components/ComplianceFooter';
import { DashboardError, DashboardSkeleton } from './components/DashboardStates';

interface AppProps {
  api?: PatientApi;
}

function App({ api = mockPatientApi }: AppProps = {}) {
  const state = usePatientDashboard(ACTIVE_PATIENT_ID, api);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <TopNav />

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6">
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
      </main>

      <ComplianceFooter />
    </div>
  );
}

export default App;
