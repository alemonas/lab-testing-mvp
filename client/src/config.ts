/**
 * The dashboard shows a single patient (see CLAUDE.md's scope decisions).
 * Kept as an app-level constant rather than a URL param or persisted
 * value — patient identity should never end up in the URL, localStorage,
 * or sessionStorage (see CLAUDE.md's PHI-handling notes).
 */
export const ACTIVE_PATIENT_ID = 'patient-maria-alvarez';
