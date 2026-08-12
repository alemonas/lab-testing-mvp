import type { LabOrder } from '../models/labOrder.js';
import type { LabResult } from '../models/labResult.js';
import type { LabAdapter, LabOrderSubmissionResult } from './labAdapter.js';

/**
 * FHIR-flavored adapter for LabCorp. Simulates a ServiceRequest/Observation
 * -shaped submission and parses a FHIR-shaped result payload — fleshed out
 * in a later task.
 */
export class LabCorpAdapter implements LabAdapter {
  async submitOrder(_order: LabOrder): Promise<LabOrderSubmissionResult> {
    throw new Error('LabCorpAdapter.submitOrder is not implemented yet');
  }

  parseResult(_payload: unknown): LabResult {
    throw new Error('LabCorpAdapter.parseResult is not implemented yet');
  }
}
