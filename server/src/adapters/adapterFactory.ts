import type { JsonDataStore } from '../data/jsonDataStore.js';
import type { Lab, LabProtocol } from '../models/lab.js';
import type { LabAdapter } from './labAdapter.js';
import { FhirAdapter } from './fhirAdapter.js';
import { Hl7Adapter } from './hl7Adapter.js';

const adaptersByProtocol: Record<LabProtocol, LabAdapter> = {
  HL7: new Hl7Adapter(),
  FHIR: new FhirAdapter(),
};

/**
 * Selects the LabAdapter for a lab's integration protocol, defaulting to
 * the Lab's own `protocol` but accepting an explicit override — this is
 * what lets a single Lab support more than one protocol across different
 * orders (e.g. a legacy HL7 interface for routine panels and a newer FHIR
 * API for specialty ones), without the factory needing to know why a
 * particular order uses one over the other. Adding a new protocol means
 * adding one adapter class and one entry in `adaptersByProtocol` — callers
 * never branch on labId or protocol themselves.
 */
export class AdapterFactory {
  constructor(private readonly dataStore: JsonDataStore) {}

  /**
   * Resolves and validates the protocol a LabOrder should use — the Lab's
   * default unless `protocolOverride` is given. Called at order-creation
   * time so the chosen protocol can be snapshotted onto the order, the
   * same way `panelSnapshot` is frozen at creation for audit purposes.
   */
  async resolveProtocol(labId: string, protocolOverride?: LabProtocol): Promise<LabProtocol> {
    const lab = await this.getLab(labId);
    const protocol = protocolOverride ?? lab.protocol;
    this.assertAdapterRegistered(protocol);
    return protocol;
  }

  /** Returns the adapter for `protocol` if given, else the Lab's default protocol. */
  async getAdapter(labId: string, protocol?: LabProtocol): Promise<LabAdapter> {
    const lab = await this.getLab(labId);
    return this.assertAdapterRegistered(protocol ?? lab.protocol);
  }

  private async getLab(labId: string): Promise<Lab> {
    const lab = await this.dataStore.getDoc<Lab>('labs', labId);
    if (!lab) {
      throw new Error(`No Lab found for labId "${labId}"`);
    }
    return lab;
  }

  private assertAdapterRegistered(protocol: LabProtocol): LabAdapter {
    const adapter = adaptersByProtocol[protocol];
    if (!adapter) {
      throw new Error(`No LabAdapter registered for protocol "${protocol}"`);
    }
    return adapter;
  }
}
