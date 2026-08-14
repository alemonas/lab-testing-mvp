import { randomUUID } from 'node:crypto';
import type { AdapterFactory } from '../adapters/adapterFactory.js';
import type { JsonDataStore } from '../data/jsonDataStore.js';
import type { LabProtocol } from '../models/lab.js';
import { LabOrder, type LabOrderRecord, type LabOrderStatus } from '../models/labOrder.js';
import type { TestPanel } from '../models/testPanel.js';

export interface CreateDraftOrderInput {
  patientId: string;
  labId: string;
  testPanelId: string;
  /** Client-generated key; retrying createDraft with the same key returns the existing order instead of creating a duplicate. */
  idempotencyKey: string;
  /** Overrides the lab's default integration protocol for this order; defaults to the Lab's own protocol when omitted. */
  protocol?: LabProtocol;
}

/**
 * Orchestrates the LabOrder lifecycle: creates draft orders (snapshotting
 * the TestPanel catalog entry — panel/reference-range data as it existed
 * at order time, for audit purposes), submits them to their lab via the
 * LabAdapter, and cancels them. LabOrder owns its own state transitions —
 * this service loads/persists the model and calls its
 * submit()/accept()/cancel() methods rather than mutating `status` itself.
 */
export class LabOrderService {
  constructor(
    private readonly dataStore: JsonDataStore,
    private readonly adapterFactory: AdapterFactory,
  ) {}

  /** Creates a draft LabOrder. Idempotent by idempotencyKey — a retried call returns the existing order rather than creating a duplicate. */
  async createDraft(input: CreateDraftOrderInput): Promise<LabOrder> {
    const existing = await this.findByIdempotencyKey(input.idempotencyKey);
    if (existing) {
      return existing;
    }

    const panel = await this.dataStore.getDoc<TestPanel>('testPanels', input.testPanelId);
    if (!panel) {
      throw new Error(`No TestPanel found for id "${input.testPanelId}"`);
    }

    const protocol = await this.adapterFactory.resolveProtocol(input.labId, input.protocol);

    const order = new LabOrder({
      id: randomUUID(),
      patientId: input.patientId,
      labId: input.labId,
      idempotencyKey: input.idempotencyKey,
      panelSnapshot: panel,
      protocol,
    });

    await this.persist(order);
    return order;
  }

  /**
   * Submits a draft order to its lab via the LabAdapter and records the
   * lab's acceptance (there's no separate async ack step to wait on since
   * the adapter's response is simulated/synchronous). Idempotent by
   * status: an order already past draft is returned as-is, without calling
   * the adapter again.
   */
  async submit(orderId: string): Promise<LabOrder> {
    const order = await this.getById(orderId);

    if (order.status === 'draft') {
      order.submit();
      await this.persist(order);

      const adapter = await this.adapterFactory.getAdapter(order.labId, order.protocol);
      const submission = await adapter.submitOrder(order);

      order.accept(submission.externalOrderId);
      await this.persist(order);
    }

    return order;
  }

  async cancel(orderId: string): Promise<LabOrder> {
    const order = await this.getById(orderId);
    order.cancel();
    await this.persist(order);
    return order;
  }

  async getById(orderId: string): Promise<LabOrder> {
    const record = await this.dataStore.getDoc<LabOrderRecord>('labOrders', orderId);
    if (!record) {
      throw new Error(`No LabOrder found for id "${orderId}"`);
    }
    return LabOrder.fromRecord(record);
  }

  /** Lists orders, optionally filtered by lab and/or status — backs `GET /orders`. */
  async list(filter: { labId?: string; status?: LabOrderStatus } = {}): Promise<LabOrder[]> {
    const records = await this.dataStore.query<LabOrderRecord>('labOrders', (record) => {
      if (filter.labId && record.labId !== filter.labId) {
        return false;
      }
      if (filter.status && record.status !== filter.status) {
        return false;
      }
      return true;
    });
    return records.map((record) => LabOrder.fromRecord(record));
  }

  private async findByIdempotencyKey(idempotencyKey: string): Promise<LabOrder | undefined> {
    const matches = await this.dataStore.query<LabOrderRecord>(
      'labOrders',
      (record) => record.idempotencyKey === idempotencyKey,
    );
    return matches[0] ? LabOrder.fromRecord(matches[0]) : undefined;
  }

  private async persist(order: LabOrder): Promise<void> {
    await this.dataStore.setDoc('labOrders', order.id, order);
  }
}
