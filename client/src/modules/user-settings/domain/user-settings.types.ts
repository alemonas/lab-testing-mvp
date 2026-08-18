import type { Patient } from '@/modules/patient-dashboard/domain/patient-dashboard.types';

/**
 * Type-only cross-module import — the shared kernel. user-settings shows the
 * same Patient shape patient-dashboard does, but fetches it independently
 * (see user-settings.api.ts) rather than importing patient-dashboard's API
 * at runtime, which the boundaries rules forbid. See the migration plan's
 * "deliberate duplication" note.
 */
export type AccountInfo = Patient;
