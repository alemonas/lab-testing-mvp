import { apiGet } from '@/shared/api/client';
import type { AccountInfo } from '../domain/user-settings.types';
import { MOCK_ACCOUNT_INFO } from './user-settings.mock-data';

export interface UserSettingsApi {
  getAccountInfo(patientId: string): Promise<AccountInfo>;
}

const MOCK_LATENCY_MS = 350;

function delay<T>(value: T, ms = MOCK_LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

export const mockUserSettingsApi: UserSettingsApi = {
  getAccountInfo(patientId) {
    if (patientId !== MOCK_ACCOUNT_INFO.id) {
      return Promise.reject(new Error(`No mocked account info for id "${patientId}"`));
    }
    return delay(MOCK_ACCOUNT_INFO);
  },
};

const GENERIC_ERROR_MESSAGE =
  'Unable to load your account information right now — please try again or contact your care team.';

/** Hits the same `GET /patients/:id` endpoint patient-dashboard's http impl does. */
export const httpUserSettingsApi: UserSettingsApi = {
  getAccountInfo(patientId) {
    return apiGet<AccountInfo>(`/patients/${patientId}`, GENERIC_ERROR_MESSAGE);
  },
};
