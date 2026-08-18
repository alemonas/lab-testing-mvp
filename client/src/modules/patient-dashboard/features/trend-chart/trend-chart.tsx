import { useState } from 'react';
import {
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BiomarkerHistoryEntry } from '../../domain/patient-dashboard.types';
import { formatShortDate } from '@/shared/lib/format-date';

interface TrendChartProps {
  entries: BiomarkerHistoryEntry[];
}

const ACCENT = '#1d9e75';
const ACCENT_DARK = '#0f6e56';
const MUTED_2 = '#9a988e';
const BORDER = '#e5e3dc';

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function formatAxisValue(value: number): string {
  return roundTo(value, 2).toString();
}

export function TrendChart({ entries }: TrendChartProps) {
  const defaultId =
    entries.find((entry) => entry.name === 'LDL Cholesterol')?.biomarkerId ??
    entries[0]?.biomarkerId;
  const [selectedId, setSelectedId] = useState(defaultId);

  const selected = entries.find((entry) => entry.biomarkerId === selectedId) ?? entries[0];

  if (!selected || selected.points.length === 0) {
    return (
      <section className="rounded-xl border border-border bg-card p-5">
        <p className="text-sm text-muted">No biomarker history to chart yet.</p>
      </section>
    );
  }

  const data = selected.points.map((point) => ({
    reportedAt: point.reportedAt,
    value: point.value,
  }));
  const latestPoint = selected.points[selected.points.length - 1]!;
  const firstDate = formatShortDate(selected.points[0]!.reportedAt);
  const lastDate = formatShortDate(latestPoint.reportedAt);
  const { low, high } = latestPoint.referenceRange;

  // Padding scaled to the data's own span rather than a fixed offset — a
  // fixed +/-10 looks fine for LDL (values in the 80s-100s) but badly
  // distorts a small-scale biomarker like hs-CRP (values around 1-2).
  const values = selected.points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;
  const padding = span > 0 ? span * 0.2 : Math.max(Math.abs(max) * 0.1, 1);
  const yDomain: [number, number] = [roundTo(min - padding, 3), roundTo(max + padding, 3)];

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">{selected.name} trend</h2>
          <p className="mt-0.5 text-xs text-muted">
            {selected.points.length} draws · {latestPoint.unit}
          </p>
        </div>
        <div>
          <label htmlFor="biomarker-select" className="sr-only">
            Choose a biomarker
          </label>
          <select
            id="biomarker-select"
            value={selected.biomarkerId}
            onChange={(event) => setSelectedId(event.target.value)}
            className="rounded-md border border-select-border bg-card px-2 py-1 text-xs text-ink"
          >
            {entries.map((entry) => (
              <option key={entry.biomarkerId} value={entry.biomarkerId}>
                {entry.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        role="img"
        aria-label={`${selected.name} trend from ${firstDate} to ${lastDate}, reference range ${low}-${high} ${latestPoint.unit}`}
      >
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <ReferenceArea
              y1={low}
              y2={high}
              ifOverflow="visible"
              fill={ACCENT}
              fillOpacity={0.1}
              strokeOpacity={0}
            />
            <XAxis
              dataKey="reportedAt"
              tickFormatter={formatShortDate}
              tick={{ fontSize: 11, fill: MUTED_2 }}
              stroke={BORDER}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatAxisValue}
              tick={{ fontSize: 11, fill: MUTED_2 }}
              stroke={BORDER}
              tickLine={false}
              width={44}
              domain={yDomain}
            />
            <Tooltip
              formatter={(value) => [`${value} ${latestPoint.unit}`, selected.name]}
              labelFormatter={(label) =>
                typeof label === 'string' ? formatShortDate(label) : label
              }
              contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: BORDER }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={ACCENT}
              strokeWidth={2.5}
              dot={{ r: 4, fill: ACCENT, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: ACCENT_DARK }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
