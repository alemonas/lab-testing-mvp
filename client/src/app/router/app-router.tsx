import { BrowserRouter, Route, Routes } from 'react-router-dom';
import type { PatientApi } from '@/modules/patient-dashboard/api/patient-dashboard.api';
import type { UserSettingsApi } from '@/modules/user-settings/api/user-settings.api';
import LoginScreen from '@/modules/authentication/screens/authentication.login';
import PatientDashboardScreen from '@/modules/patient-dashboard/screens/patient-dashboard.index';
import UserSettingsScreen from '@/modules/user-settings/screens/user-settings.index';
import { AppShell } from '../shell/app-shell';

interface AppRouterProps {
  patientApi?: PatientApi;
  userSettingsApi?: UserSettingsApi;
}

/**
 * The composition root's route table. No route guard — "/dashboard" and
 * "/settings" render regardless of login state (see CLAUDE.md's non-goals:
 * real auth/route-guarding is explicitly out of scope for this build).
 */
export function AppRouter({ patientApi, userSettingsApi }: AppRouterProps = {}) {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<LoginScreen />} />
          <Route path="/dashboard" element={<PatientDashboardScreen api={patientApi} />} />
          <Route path="/settings" element={<UserSettingsScreen api={userSettingsApi} />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
