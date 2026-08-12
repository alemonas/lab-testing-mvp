/** A numeric reference range a biomarker reading is compared against. */
export interface ReferenceRange {
  low: number;
  high: number;
}

/**
 * Catalog definition of a single measurable biomarker within a TestPanel
 * (e.g. "LDL Cholesterol"). Bounded, always embedded in a TestPanel — never
 * a top-level collection.
 */
export interface Biomarker {
  id: string;
  name: string;
  unit: string;
  referenceRange: ReferenceRange;
}
