import type { LabOrder } from '../models/labOrder.js';
import type { LabResult } from '../models/labResult.js';
import type { LabAdapter, LabOrderSubmissionResult } from './labAdapter.js';

/**
 * HL7-flavored adapter for Quest. Simulates an ORM^O01-shaped submission
 * and parses an HL7-shaped result payload — fleshed out in a later task.
 */
export class QuestAdapter implements LabAdapter {
  async submitOrder(_order: LabOrder): Promise<LabOrderSubmissionResult> {
    throw new Error('QuestAdapter.submitOrder is not implemented yet');
  }

  parseResult(_payload: unknown): LabResult {
    throw new Error('QuestAdapter.parseResult is not implemented yet');
  }
}
