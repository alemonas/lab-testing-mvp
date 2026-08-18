/**
 * Mirrors app/server's response shapes field-for-field (see
 * server/src/models/patient.ts and server/src/services/patientService.ts) so
 * a real `GET /patients/:id/biomarkers` response satisfies these types with
 * zero mapping — see CLAUDE.md's "Data source" section.
 */

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  /** ISO 8601 date (e.g. "1990-05-14"). */
  dateOfBirth: string;
  email: string;
  phone?: string;
}

export interface ReferenceRange {
  low: number;
  high: number;
}

export interface BiomarkerHistoryPoint {
  labResultId: string;
  value: number;
  unit: string;
  referenceRange: ReferenceRange;
  /** ISO 8601 timestamp. */
  reportedAt: string;
}

export interface BiomarkerHistoryEntry {
  biomarkerId: string;
  name: string;
  /** Chronologically ascending (oldest first). */
  points: BiomarkerHistoryPoint[];
}

export type ResultRangeStatus = 'below' | 'in-range' | 'above';
export type ResultTrend = 'up' | 'down' | 'flat';

export interface RecentResult {
  biomarkerId: string;
  name: string;
  value: number;
  unit: string;
  status: ResultRangeStatus;
  /** null when there's no prior draw to compare against. */
  trend: ResultTrend | null;
  /** Display label, e.g. "Improved", "In range", "Above range". */
  label: string;
  reportedAt: string;
}

export interface AiSuggestion {
  summary: string;
  disclaimer: string;
}
