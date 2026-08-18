import type { AccountInfo } from '../domain/user-settings.types';

/**
 * Duplicates patient-dashboard's mock patient fixture on purpose — see the
 * migration plan's "deliberate duplication" note. Keeping user-settings
 * fully independent of patient-dashboard's runtime means each module can
 * change its own fixture without coordinating with the other.
 */
export const MOCK_ACCOUNT_INFO: AccountInfo = {
  id: 'patient-maria-alvarez',
  firstName: 'Maria',
  lastName: 'Alvarez',
  dateOfBirth: '1985-03-22',
  email: 'maria.alvarez@example.com',
  phone: '555-0101',
};
