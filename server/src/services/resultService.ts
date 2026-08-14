import type { AdapterFactory } from '../adapters/adapterFactory.js';
import type { JsonDataStore } from '../data/jsonDataStore.js';
import type { LabProtocol } from '../models/lab.js';
import { LabOrder, type LabOrderRecord } from '../models/labOrder.js';
import type { LabResult } from '../models/labResult.js';

/**
 * Handles a simulated inbound result webhook for a given lab: parses the
 * lab's raw payload via the matching LabAdapter, matches it back to the
 * LabOrder that placed it (by the lab's own external order id — the field
 * idempotent matching keys off, same as the accession/message id CLAUDE.md
 * calls out), and drives that order's `receiveResult()` transition.
 * Persisting the LabResult here is what makes it show up in the patient's
 * biomarker history — PatientService reads the same `labResults` collection
 * this writes to.
 */
export class ResultService {
  constructor(
    private readonly dataStore: JsonDataStore,
    private readonly adapterFactory: AdapterFactory,
  ) {}

  /**
   * Idempotent by the order's status: a payload for an already-resulted
   * order returns the previously stored LabResult instead of re-applying
   * the transition (which the LabOrder model would reject anyway).
   *
   * `protocol` lets the caller declare which protocol this payload is
   * shaped as, overriding the lab's default — unlike order submission,
   * this can't be derived from the matching LabOrder, since which order
   * it is isn't known until *after* the payload is parsed. In a real
   * deployment this is implicit in which callback URL/credentials
   * received the request; here the caller (standing in for the lab)
   * states it explicitly, same as it already does for `labId`.
   */
  async receiveResult(labId: string, payload: unknown, protocol?: LabProtocol): Promise<LabResult> {
    const adapter = await this.adapterFactory.getAdapter(labId, protocol);
    const parsed = adapter.parseResult(payload);

    const order = await this.findOrderByExternalOrderId(parsed.externalOrderId);
    if (!order) {
      throw new Error(`No LabOrder found for externalOrderId "${parsed.externalOrderId}"`);
    }

    if (order.status === 'resulted') {
      const existing = order.labResultId
        ? await this.dataStore.getDoc<LabResult>('labResults', order.labResultId)
        : undefined;
      if (existing) {
        return existing;
      }
    }

    order.receiveResult(parsed);
    await this.dataStore.setDoc('labOrders', order.id, order);
    await this.dataStore.setDoc('labResults', parsed.id, parsed);

    return parsed;
  }

  private async findOrderByExternalOrderId(externalOrderId: string): Promise<LabOrder | undefined> {
    const matches = await this.dataStore.query<LabOrderRecord>(
      'labOrders',
      (record) => record.externalOrderId === externalOrderId,
    );
    return matches[0] ? LabOrder.fromRecord(matches[0]) : undefined;
  }
}
