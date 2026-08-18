import { describe, expect, it } from 'vitest';
import type { RecentResult } from '../domain/patient-dashboard.types';
import { AI_DISCLAIMER, getAiSuggestion } from './ai-suggestion';

function result(overrides: Partial<RecentResult>): RecentResult {
  return {
    biomarkerId: 'biomarker-x',
    name: 'Biomarker X',
    value: 1,
    unit: 'unit',
    status: 'in-range',
    trend: null,
    label: 'In range',
    reportedAt: '2026-08-10',
    ...overrides,
  };
}

describe('getAiSuggestion', () => {
  it('always attaches the fixed disclaimer', () => {
    expect(getAiSuggestion([]).disclaimer).toBe(AI_DISCLAIMER);
  });

  it('calls out an improved biomarker by name', () => {
    const { summary } = getAiSuggestion([
      result({ name: 'LDL Cholesterol', label: 'Improved', status: 'in-range' }),
    ]);

    expect(summary).toContain('LDL Cholesterol');
    expect(summary).toContain('moved back into range');
  });

  it('calls out a biomarker that remains above range', () => {
    const { summary } = getAiSuggestion([
      result({ name: 'hs-CRP', label: 'Above range', status: 'above' }),
    ]);

    expect(summary).toContain('hs-CRP');
    expect(summary).toContain('above the reference range');
  });

  it('joins multiple flagged biomarkers into a single readable list', () => {
    const { summary } = getAiSuggestion([
      result({ name: 'hs-CRP', label: 'Above range', status: 'above' }),
      result({ name: 'Total Cholesterol', label: 'Above range', status: 'above' }),
    ]);

    expect(summary).toContain('hs-CRP and Total Cholesterol');
  });

  it('falls back to a reassuring message when nothing is flagged', () => {
    const { summary } = getAiSuggestion([result({ label: 'In range', status: 'in-range' })]);

    expect(summary).toContain('within their reference ranges');
  });
});
