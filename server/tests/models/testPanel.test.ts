import { describe, expect, it } from 'vitest';
import type { Biomarker } from '../../src/models/biomarker.js';
import { createTestPanel } from '../../src/models/testPanel.js';

const ldl: Biomarker = { id: 'bm_ldl', name: 'LDL Cholesterol', unit: 'mg/dL', referenceRange: { low: 0, high: 100 } };
const hdl: Biomarker = { id: 'bm_hdl', name: 'HDL Cholesterol', unit: 'mg/dL', referenceRange: { low: 40, high: 60 } };

describe('createTestPanel', () => {
  it('constructs a TestPanel from valid input', () => {
    const panel = createTestPanel({ id: 'panel_longevity', name: 'Longevity Baseline', biomarkers: [ldl, hdl] });

    expect(panel).toEqual({
      id: 'panel_longevity',
      name: 'Longevity Baseline',
      biomarkers: [ldl, hdl],
    });
  });

  it('throws when id is missing', () => {
    expect(() => createTestPanel({ id: '', name: 'Longevity Baseline', biomarkers: [ldl] })).toThrow(/id/);
  });

  it('throws when name is missing', () => {
    expect(() => createTestPanel({ id: 'panel_longevity', name: '', biomarkers: [ldl] })).toThrow(/name/);
  });

  it('throws when biomarkers is empty', () => {
    expect(() =>
      createTestPanel({ id: 'panel_longevity', name: 'Longevity Baseline', biomarkers: [] }),
    ).toThrow(/at least one biomarker/);
  });

  it('throws when biomarker ids collide', () => {
    expect(() =>
      createTestPanel({
        id: 'panel_longevity',
        name: 'Longevity Baseline',
        biomarkers: [ldl, { ...hdl, id: ldl.id }],
      }),
    ).toThrow(/unique/);
  });
});
