import type { LabProtocol } from './lab.js';
import type { TestPanel } from './testPanel.js';

export type LabOrderStatus = 'draft' | 'submitted' | 'accepted' | 'resulted' | 'cancelled';

/** Minimal shape LabOrder needs from a LabResult to link back to it — avoids a hard dependency on the LabResult model. */
export interface ReceivedResult {
  id: string;
}

export interface CreateLabOrderInput {
  id: string;
  patientId: string;
  labId: string;
  /** Client-generated key so retried submissions don't create duplicate orders. */
  idempotencyKey: string;
  /**
   * Denormalized snapshot of the TestPanel (with its biomarkers/reference
   * ranges) as it existed at order creation — audit/compliance requirement,
   * frozen even if the catalog entry changes later.
   */
  panelSnapshot: TestPanel;
  /**
   * The integration protocol this order uses — the Lab's default unless
   * AdapterFactory.resolveProtocol was given an explicit override.
   * Snapshotted at creation, same audit rationale as panelSnapshot: stays
   * stable even if the lab's default protocol changes later.
   */
  protocol: LabProtocol;
}

/** Plain-data shape of a persisted LabOrder — every field, no methods. */
export interface LabOrderRecord {
  id: string;
  patientId: string;
  labId: string;
  idempotencyKey: string;
  panelSnapshot: TestPanel;
  protocol: LabProtocol;
  createdAt: string;
  status: LabOrderStatus;
  submittedAt?: string;
  externalOrderId?: string;
  acceptedAt?: string;
  labResultId?: string;
  resultedAt?: string;
  cancelledAt?: string;
}

/**
 * The request to run a panel for a patient at a lab. Owns its own status
 * transitions — the service layer calls submit()/accept()/receiveResult()/
 * cancel() rather than mutating `status` directly, so invalid transitions
 * are impossible to make it through the model layer.
 */
export class LabOrder {
  readonly id: string;
  readonly patientId: string;
  readonly labId: string;
  readonly idempotencyKey: string;
  readonly panelSnapshot: TestPanel;
  readonly protocol: LabProtocol;
  readonly createdAt: string;

  status: LabOrderStatus;
  submittedAt?: string;
  /** The lab's own identifier for this order (HL7 accession no. / FHIR ServiceRequest id), recorded on accept(). */
  externalOrderId?: string;
  acceptedAt?: string;
  labResultId?: string;
  resultedAt?: string;
  cancelledAt?: string;

  /**
   * Reconstructs a LabOrder (with its transition methods) from a persisted
   * record — e.g. a doc read back from the data store. Bypasses the
   * constructor's fresh-draft initialization since the record already
   * carries its real status and timestamps.
   */
  static fromRecord(record: LabOrderRecord): LabOrder {
    return Object.assign(Object.create(LabOrder.prototype) as LabOrder, record);
  }

  constructor(input: CreateLabOrderInput) {
    if (!input.id) {
      throw new Error('LabOrder requires an id');
    }
    if (!input.patientId) {
      throw new Error('LabOrder requires a patientId');
    }
    if (!input.labId) {
      throw new Error('LabOrder requires a labId');
    }
    if (!input.idempotencyKey) {
      throw new Error('LabOrder requires an idempotencyKey');
    }
    if (!input.panelSnapshot) {
      throw new Error('LabOrder requires a panelSnapshot');
    }
    if (!input.protocol) {
      throw new Error('LabOrder requires a protocol');
    }

    this.id = input.id;
    this.patientId = input.patientId;
    this.labId = input.labId;
    this.idempotencyKey = input.idempotencyKey;
    this.panelSnapshot = input.panelSnapshot;
    this.protocol = input.protocol;
    this.createdAt = new Date().toISOString();
    this.status = 'draft';
  }

  /** draft -> submitted. */
  submit(): void {
    this.assertStatus('draft', 'submit');
    this.status = 'submitted';
    this.submittedAt = new Date().toISOString();
  }

  /** submitted -> accepted, recording the lab's external order identifier. */
  accept(externalOrderId: string): void {
    this.assertStatus('submitted', 'accept');
    if (!externalOrderId) {
      throw new Error('accept requires an externalOrderId');
    }
    this.status = 'accepted';
    this.acceptedAt = new Date().toISOString();
    this.externalOrderId = externalOrderId;
  }

  /** accepted -> resulted. */
  receiveResult(result: ReceivedResult): void {
    this.assertStatus('accepted', 'receiveResult');
    this.status = 'resulted';
    this.resultedAt = new Date().toISOString();
    this.labResultId = result.id;
  }

  /** Any pre-resulted status -> cancelled. A resulted or already-cancelled order can't be cancelled. */
  cancel(): void {
    if (this.status === 'resulted' || this.status === 'cancelled') {
      throw new Error(`Cannot cancel a LabOrder in status "${this.status}"`);
    }
    this.status = 'cancelled';
    this.cancelledAt = new Date().toISOString();
  }

  private assertStatus(required: LabOrderStatus, action: string): void {
    if (this.status !== required) {
      throw new Error(
        `Cannot ${action} a LabOrder in status "${this.status}" (expected "${required}")`,
      );
    }
  }
}
