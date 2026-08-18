import type { RecentResult } from '../../domain/patient-dashboard.types';
import { ResultCard } from './result-card';

interface RecentResultsGridProps {
  results: RecentResult[];
}

export function RecentResultsGrid({ results }: RecentResultsGridProps) {
  if (results.length === 0) {
    return <p className="text-sm text-muted">No results yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {results.map((result) => (
        <ResultCard key={result.biomarkerId} result={result} />
      ))}
    </div>
  );
}
