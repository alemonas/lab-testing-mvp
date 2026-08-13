import type { BiomarkerHistoryEntry, ReferenceRange } from '../api/types';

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

function statusFor(value: number, range: ReferenceRange): ResultRangeStatus {
  if (value < range.low) return 'below';
  if (value > range.high) return 'above';
  return 'in-range';
}

function trendFor(latest: number, previous: number): ResultTrend {
  if (latest < previous) return 'down';
  if (latest > previous) return 'up';
  return 'flat';
}

function labelFor(
  status: ResultRangeStatus,
  previousStatus: ResultRangeStatus | undefined,
): string {
  if (previousStatus && previousStatus !== 'in-range' && status === 'in-range') {
    return 'Improved';
  }
  if (status === 'above') return 'Above range';
  if (status === 'below') return 'Below range';
  return 'In range';
}

/**
 * There's no dedicated "recent results" endpoint on the backend — this
 * derives the latest reading per biomarker from BiomarkerHistoryEntry[]
 * client-side, exactly what a real frontend consuming
 * GET /patients/:id/biomarkers would also have to do. See CLAUDE.md.
 */
export function getRecentResults(entries: BiomarkerHistoryEntry[]): RecentResult[] {
  return entries
    .filter((entry) => entry.points.length > 0)
    .map((entry) => {
      const latest = entry.points[entry.points.length - 1]!;
      const previous = entry.points.length > 1 ? entry.points[entry.points.length - 2] : undefined;

      const status = statusFor(latest.value, latest.referenceRange);
      const previousStatus = previous
        ? statusFor(previous.value, previous.referenceRange)
        : undefined;
      const trend = previous ? trendFor(latest.value, previous.value) : null;

      return {
        biomarkerId: entry.biomarkerId,
        name: entry.name,
        value: latest.value,
        unit: latest.unit,
        status,
        trend,
        label: labelFor(status, previousStatus),
        reportedAt: latest.reportedAt,
      };
    });
}

/** Most recent `reportedAt` across all entries, or null if there's no data. */
export function getLatestReportedAt(entries: BiomarkerHistoryEntry[]): string | null {
  const dates = entries.flatMap((entry) => entry.points.map((point) => point.reportedAt));
  if (dates.length === 0) return null;
  return dates.reduce((latest, date) => (date > latest ? date : latest));
}
