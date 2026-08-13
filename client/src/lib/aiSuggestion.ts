import type { RecentResult } from './recentResults';

export interface AiSuggestion {
  summary: string;
  disclaimer: string;
}

export const AI_DISCLAIMER =
  'Not a medical device. AI-generated, for informational purposes only — talk to your provider before acting on this.';

function listNames(results: RecentResult[]): string {
  const names = results.map((result) => result.name);
  if (names.length === 1) return names[0]!;
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

/**
 * Rule-based, deterministic — not a live LLM call (see CLAUDE.md). Also
 * deliberately stays generic ("discuss with your care team") rather than
 * naming specific treatments or medications: this dashboard has no
 * treatments catalog to draw from, and recommending specific clinical
 * interventions from a rule-based function would overstate what it
 * actually knows — the disclaimer alone isn't a substitute for staying
 * within what the data can honestly support.
 */
export function getAiSuggestion(results: RecentResult[]): AiSuggestion {
  const improved = results.filter((result) => result.label === 'Improved');
  const aboveRange = results.filter((result) => result.status === 'above');
  const belowRange = results.filter((result) => result.status === 'below');

  const sentences: string[] = [];

  if (improved.length > 0) {
    const verb = improved.length === 1 ? 'has' : 'have';
    sentences.push(
      `${listNames(improved)} ${verb} moved back into range — a follow-up panel in a few months would help confirm the trend holds.`,
    );
  }

  if (aboveRange.length > 0) {
    const verb = aboveRange.length === 1 ? 'remains' : 'remain';
    sentences.push(
      `${listNames(aboveRange)} ${verb} above the reference range and may be worth discussing with your care team at your next visit.`,
    );
  }

  if (belowRange.length > 0) {
    const verb = belowRange.length === 1 ? 'is' : 'are';
    sentences.push(`${listNames(belowRange)} ${verb} below the reference range.`);
  }

  if (sentences.length === 0) {
    sentences.push(
      'All recent results are within their reference ranges — nothing stands out to flag right now.',
    );
  }

  return { summary: sentences.join(' '), disclaimer: AI_DISCLAIMER };
}
