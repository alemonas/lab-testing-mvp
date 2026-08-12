import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JsonDataStore } from '../../src/data/jsonDataStore.js';

interface Patient {
  id: string;
  name: string;
}

describe('JsonDataStore', () => {
  let dir: string;
  let filePath: string;
  let store: JsonDataStore;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'readyrx-data-'));
    filePath = path.join(dir, 'db.json');
    await writeFile(
      filePath,
      JSON.stringify({ patients: {}, labs: {}, testPanels: {}, labOrders: {}, labResults: {} }),
    );
    store = new JsonDataStore(filePath);
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('returns an empty collection when nothing has been written', async () => {
    await expect(store.getCollection<Patient>('patients')).resolves.toEqual({});
  });

  it('returns undefined for a doc that does not exist', async () => {
    await expect(store.getDoc<Patient>('patients', 'missing')).resolves.toBeUndefined();
  });

  it('round-trips a document through setDoc/getDoc', async () => {
    await store.setDoc<Patient>('patients', 'p1', { id: 'p1', name: 'Ada Lovelace' });

    await expect(store.getDoc<Patient>('patients', 'p1')).resolves.toEqual({
      id: 'p1',
      name: 'Ada Lovelace',
    });
  });

  it('persists writes to disk so a fresh store instance sees them', async () => {
    await store.setDoc<Patient>('patients', 'p1', { id: 'p1', name: 'Ada Lovelace' });

    const reopened = new JsonDataStore(filePath);
    await expect(reopened.getDoc<Patient>('patients', 'p1')).resolves.toEqual({
      id: 'p1',
      name: 'Ada Lovelace',
    });
  });

  it('filters a collection with query()', async () => {
    await store.setDoc<Patient>('patients', 'p1', { id: 'p1', name: 'Ada Lovelace' });
    await store.setDoc<Patient>('patients', 'p2', { id: 'p2', name: 'Alan Turing' });

    const results = await store.query<Patient>('patients', (p) => p.name.startsWith('Ada'));

    expect(results).toEqual([{ id: 'p1', name: 'Ada Lovelace' }]);
  });

  it('does not clobber other collections when writing a doc', async () => {
    await store.setDoc('labs', 'lab1', { id: 'lab1', name: 'Quest' });
    await store.setDoc<Patient>('patients', 'p1', { id: 'p1', name: 'Ada Lovelace' });

    await expect(store.getDoc('labs', 'lab1')).resolves.toEqual({ id: 'lab1', name: 'Quest' });
  });
});
