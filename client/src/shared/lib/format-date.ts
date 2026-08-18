const shortDateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const longDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

/** e.g. "Aug 10" — used on result cards and chart axes. */
export function formatShortDate(iso: string): string {
  return shortDateFormatter.format(new Date(iso));
}

/** e.g. "Aug 10, 2026" — used for "last updated" in the patient header. */
export function formatLongDate(iso: string): string {
  return longDateFormatter.format(new Date(iso));
}
