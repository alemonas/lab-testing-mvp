import type { RecentResult } from '../../domain/patient-dashboard.types';
import { formatShortDate } from '@/shared/lib/format-date';

interface ResultCardProps {
  result: RecentResult;
}

const TREND_ARROW: Record<'up' | 'down' | 'flat', string> = { up: '↑', down: '↓', flat: '' };

// Status is always conveyed by this text label, never by color alone —
// see CLAUDE.md's "Status is never color-only" principle.
export function ResultCard({ result }: ResultCardProps) {
  const isGood = result.label === 'Improved' || result.label === 'In range';
  const statusClass = isGood ? 'text-accent-dark' : 'text-disclaimer-ink';
  const arrow = result.trend ? TREND_ARROW[result.trend] : '';

  return (
    <div className="rounded-lg bg-chip p-4">
      <p className="text-xs text-muted">{result.name}</p>
      <p className="mt-1 text-xl font-semibold text-ink">
        {result.value} <span className="text-sm font-normal text-muted">{result.unit}</span>
      </p>
      <p className={`mt-1.5 text-xs ${statusClass}`}>
        {arrow && `${arrow} `}
        {result.label} · {formatShortDate(result.reportedAt)}
      </p>
    </div>
  );
}
