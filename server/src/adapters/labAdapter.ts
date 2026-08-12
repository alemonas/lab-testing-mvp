import type { LabOrder } from '../models/labOrder.js';
import type { LabResult } from '../models/labResult.js';

/** What a lab hands back immediately on order submission (its own order identifier). */
export interface LabOrderSubmissionResult {
  /** The lab's own identifier for the order (HL7 accession no. / FHIR ServiceRequest id). */
  externalOrderId: string;
  /** The simulated protocol-shaped submission payload, kept for audit — no live call is made. */
  rawMessage: string;
}

/**
 * Integration boundary for a partner lab. One implementation per lab
 * protocol (QuestAdapter for HL7, LabCorpAdapter for FHIR) — adding a new
 * lab means adding one adapter class, not touching callers. Both
 * submission and result parsing are simulated (no live network calls) per
 * the CLAUDE.md scoping.
 */
export interface LabAdapter {
  submitOrder(order: LabOrder): Promise<LabOrderSubmissionResult>;
  parseResult(payload: unknown): LabResult;
}
