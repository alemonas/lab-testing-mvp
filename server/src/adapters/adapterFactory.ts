import type { JsonDataStore } from '../data/jsonDataStore.js';
import type { Lab, LabProtocol } from '../models/lab.js';
import type { LabAdapter } from './labAdapter.js';
import { LabCorpAdapter } from './labCorpAdapter.js';
import { QuestAdapter } from './questAdapter.js';

const adaptersByProtocol: Record<LabProtocol, LabAdapter> = {
  HL7: new QuestAdapter(),
  FHIR: new LabCorpAdapter(),
};

/**
 * Selects the LabAdapter for a LabOrder's lab by looking up the Lab's
 * integration protocol and dispatching to the adapter that speaks it.
 * Adding a new lab means adding one adapter class and one entry in
 * `adaptersByProtocol` — callers never branch on labId themselves.
 */
export class AdapterFactory {
  constructor(private readonly dataStore: JsonDataStore) {}

  async getAdapter(labId: string): Promise<LabAdapter> {
    const lab = await this.dataStore.getDoc<Lab>('labs', labId);
    if (!lab) {
      throw new Error(`No Lab found for labId "${labId}"`);
    }

    const adapter = adaptersByProtocol[lab.protocol];
    if (!adapter) {
      throw new Error(`No LabAdapter registered for protocol "${lab.protocol}"`);
    }

    return adapter;
  }
}
