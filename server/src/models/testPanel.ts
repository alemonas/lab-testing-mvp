import type { Biomarker } from './biomarker.js';

/**
 * Catalog/reference entry for an orderable test panel (e.g. "Longevity
 * Baseline"). Embeds its bounded biomarker list — always read/written
 * together with the panel, never queried independently.
 */
export interface TestPanel {
  id: string;
  name: string;
  biomarkers: Biomarker[];
}

export interface CreateTestPanelInput {
  id: string;
  name: string;
  biomarkers: Biomarker[];
}

/** Validates and constructs a TestPanel. Throws on missing fields or an empty biomarker list. */
export function createTestPanel(input: CreateTestPanelInput): TestPanel {
  if (!input.id) {
    throw new Error('TestPanel requires an id');
  }
  if (!input.name) {
    throw new Error('TestPanel requires a name');
  }
  if (input.biomarkers.length === 0) {
    throw new Error('TestPanel requires at least one biomarker');
  }

  const ids = new Set(input.biomarkers.map((b) => b.id));
  if (ids.size !== input.biomarkers.length) {
    throw new Error('TestPanel biomarker ids must be unique');
  }

  return { id: input.id, name: input.name, biomarkers: input.biomarkers };
}
