import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdapterFactory } from '../../src/adapters/adapterFactory.js';
import { FhirAdapter } from '../../src/adapters/fhirAdapter.js';
import { Hl7Adapter } from '../../src/adapters/hl7Adapter.js';
import { JsonDataStore } from '../../src/data/jsonDataStore.js';

describe('AdapterFactory', () => {
  let dir: string;
  let dataStore: JsonDataStore;
  let factory: AdapterFactory;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'labrx-adapter-factory-'));
    const filePath = path.join(dir, 'db.json');
    await writeFile(
      filePath,
      JSON.stringify({
        patients: {},
        labs: {
          'lab-quest': { id: 'lab-quest', name: 'Quest Diagnostics', protocol: 'HL7' },
          'lab-labcorp': { id: 'lab-labcorp', name: 'LabCorp', protocol: 'FHIR' },
        },
        testPanels: {},
        labOrders: {},
        labResults: {},
      }),
    );
    dataStore = new JsonDataStore(filePath);
    factory = new AdapterFactory(dataStore);
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('returns an Hl7Adapter for an HL7 lab', async () => {
    const adapter = await factory.getAdapter('lab-quest');
    expect(adapter).toBeInstanceOf(Hl7Adapter);
  });

  it('returns a FhirAdapter for a FHIR lab', async () => {
    const adapter = await factory.getAdapter('lab-labcorp');
    expect(adapter).toBeInstanceOf(FhirAdapter);
  });

  it('throws when the labId has no matching Lab', async () => {
    await expect(factory.getAdapter('lab-unknown')).rejects.toThrow(/lab-unknown/);
  });

  it('returns a FhirAdapter for an HL7 lab when given an explicit FHIR override', async () => {
    const adapter = await factory.getAdapter('lab-quest', 'FHIR');
    expect(adapter).toBeInstanceOf(FhirAdapter);
  });

  describe('resolveProtocol', () => {
    it("resolves to the lab's default protocol when no override is given", async () => {
      await expect(factory.resolveProtocol('lab-quest')).resolves.toBe('HL7');
    });

    it('resolves to the override when one is given, regardless of the lab default', async () => {
      await expect(factory.resolveProtocol('lab-quest', 'FHIR')).resolves.toBe('FHIR');
    });

    it('throws when the labId has no matching Lab', async () => {
      await expect(factory.resolveProtocol('lab-unknown')).rejects.toThrow(/lab-unknown/);
    });
  });
});
