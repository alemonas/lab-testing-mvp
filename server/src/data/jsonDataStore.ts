import { readFile, writeFile } from 'node:fs/promises';
import { type CollectionName, type StoreFile, emptyStore } from './collections.js';

/**
 * Thin Firestore-shaped data-access layer backed by a single JSON file.
 * Each top-level key is a "collection" of `{ [id]: doc }`, mirroring how the
 * same data would be laid out as Firestore collections/documents — swapping
 * in real Firestore later means replacing this file only.
 */
export class JsonDataStore {
  constructor(private readonly filePath: string) {}

  async getCollection<T>(name: CollectionName): Promise<Record<string, T>> {
    const store = await this.readStore();
    return store[name] as Record<string, T>;
  }

  async getDoc<T>(name: CollectionName, id: string): Promise<T | undefined> {
    const collection = await this.getCollection<T>(name);
    return collection[id];
  }

  async setDoc<T>(name: CollectionName, id: string, doc: T): Promise<void> {
    const store = await this.readStore();
    store[name][id] = doc;
    await this.writeStore(store);
  }

  async query<T>(name: CollectionName, predicate: (doc: T) => boolean): Promise<T[]> {
    const collection = await this.getCollection<T>(name);
    return Object.values(collection).filter(predicate);
  }

  private async readStore(): Promise<StoreFile> {
    try {
      const raw = await readFile(this.filePath, 'utf-8');
      return JSON.parse(raw) as StoreFile;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        return emptyStore();
      }
      throw err;
    }
  }

  private async writeStore(store: StoreFile): Promise<void> {
    await writeFile(this.filePath, JSON.stringify(store, null, 2), 'utf-8');
  }
}
