import type { AiSuggestion } from '../../domain/patient-dashboard.types';

interface AiSuggestionCardProps {
  suggestion: AiSuggestion;
}

/**
 * The disclaimer strip is a permanent part of this card's layout, not a
 * dismissible tooltip or toast — it must be visible any time the suggestion
 * is. See CLAUDE.md's "AI content is visually bounded and undismissable".
 */
export function AiSuggestionCard({ suggestion }: AiSuggestionCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <p className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-ink">
        <span aria-hidden="true">✦</span> AI suggestion
      </p>
      <p className="mb-2.5 text-sm leading-relaxed text-ink">{suggestion.summary}</p>
      <div className="rounded-lg bg-disclaimer px-2.5 py-2 text-xs text-disclaimer-ink">
        {suggestion.disclaimer}
      </div>
    </section>
  );
}
