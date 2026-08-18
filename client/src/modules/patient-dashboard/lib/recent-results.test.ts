import { describe, expect, it } from 'vitest';
import type { BiomarkerHistoryEntry } from '../domain/patient-dashboard.types';
import { getLatestReportedAt, getRecentResults } from './recent-results';

const LDL_RANGE = { low: 0, high: 100 };
const HDL_RANGE = { low: 40, high: 60 };
const CRP_RANGE = { low: 0, high: 1 };

describe('getRecentResults', () => {
  it('labels a biomarker that crossed from out-of-range into range as "Improved"', () => {
    const entries: BiomarkerHistoryEntry[] = [
      {
        biomarkerId: 'biomarker-ldl',
        name: 'LDL Cholesterol',
        points: [
          {
            labResultId: 'r1',
            value: 138,
            unit: 'mg/dL',
            referenceRange: LDL_RANGE,
            reportedAt: '2026-03-14',
          },
          {
            labResultId: 'r2',
            value: 92,
            unit: 'mg/dL',
            referenceRange: LDL_RANGE,
            reportedAt: '2026-08-10',
          },
        ],
      },
    ];

    const [result] = getRecentResults(entries);

    expect(result).toMatchObject({
      value: 92,
      status: 'in-range',
      trend: 'down',
      label: 'Improved',
    });
  });

  it('labels a biomarker that stayed in range as "In range" with no special trend label', () => {
    const entries: BiomarkerHistoryEntry[] = [
      {
        biomarkerId: 'biomarker-hdl',
        name: 'HDL Cholesterol',
        points: [
          {
            labResultId: 'r1',
            value: 54,
            unit: 'mg/dL',
            referenceRange: HDL_RANGE,
            reportedAt: '2026-03-14',
          },
          {
            labResultId: 'r2',
            value: 58,
            unit: 'mg/dL',
            referenceRange: HDL_RANGE,
            reportedAt: '2026-08-10',
          },
        ],
      },
    ];

    const [result] = getRecentResults(entries);

    expect(result).toMatchObject({ value: 58, status: 'in-range', trend: 'up', label: 'In range' });
  });

  it('labels a biomarker that stayed above range as "Above range"', () => {
    const entries: BiomarkerHistoryEntry[] = [
      {
        biomarkerId: 'biomarker-hs-crp',
        name: 'hs-CRP',
        points: [
          {
            labResultId: 'r1',
            value: 2.1,
            unit: 'mg/L',
            referenceRange: CRP_RANGE,
            reportedAt: '2026-03-14',
          },
          {
            labResultId: 'r2',
            value: 1.1,
            unit: 'mg/L',
            referenceRange: CRP_RANGE,
            reportedAt: '2026-08-10',
          },
        ],
      },
    ];

    const [result] = getRecentResults(entries);

    expect(result).toMatchObject({
      value: 1.1,
      status: 'above',
      trend: 'down',
      label: 'Above range',
    });
  });

  it('has no trend when there is only a single draw', () => {
    const entries: BiomarkerHistoryEntry[] = [
      {
        biomarkerId: 'biomarker-hdl',
        name: 'HDL Cholesterol',
        points: [
          {
            labResultId: 'r1',
            value: 54,
            unit: 'mg/dL',
            referenceRange: HDL_RANGE,
            reportedAt: '2026-03-14',
          },
        ],
      },
    ];

    const [result] = getRecentResults(entries);

    expect(result?.trend).toBeNull();
  });

  it('skips entries with no points', () => {
    const entries: BiomarkerHistoryEntry[] = [
      { biomarkerId: 'biomarker-hdl', name: 'HDL Cholesterol', points: [] },
    ];

    expect(getRecentResults(entries)).toEqual([]);
  });
});

describe('getLatestReportedAt', () => {
  it('returns the most recent reportedAt across all entries', () => {
    const entries: BiomarkerHistoryEntry[] = [
      {
        biomarkerId: 'biomarker-ldl',
        name: 'LDL Cholesterol',
        points: [
          {
            labResultId: 'r1',
            value: 138,
            unit: 'mg/dL',
            referenceRange: LDL_RANGE,
            reportedAt: '2026-03-14',
          },
          {
            labResultId: 'r2',
            value: 92,
            unit: 'mg/dL',
            referenceRange: LDL_RANGE,
            reportedAt: '2026-08-10',
          },
        ],
      },
      {
        biomarkerId: 'biomarker-hdl',
        name: 'HDL Cholesterol',
        points: [
          {
            labResultId: 'r1',
            value: 54,
            unit: 'mg/dL',
            referenceRange: HDL_RANGE,
            reportedAt: '2026-04-18',
          },
        ],
      },
    ];

    expect(getLatestReportedAt(entries)).toBe('2026-08-10');
  });

  it('returns null when there are no points at all', () => {
    expect(getLatestReportedAt([])).toBeNull();
  });
});
