import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { httpPatientApi } from '@/modules/patient-dashboard/api/patient-dashboard.http-api';
import { httpUserSettingsApi } from '@/modules/user-settings/api/user-settings.api';
import { AuthProvider } from '@/modules/authentication/providers/auth-provider';
import { AppRouter } from './app/router/app-router';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <AppRouter patientApi={httpPatientApi} userSettingsApi={httpUserSettingsApi} />
    </AuthProvider>
  </StrictMode>,
);
