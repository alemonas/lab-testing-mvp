export const COLLECTION_NAMES = ['patients', 'labs', 'testPanels', 'labOrders', 'labResults'] as const;

export type CollectionName = (typeof COLLECTION_NAMES)[number];

export type StoreFile = Record<CollectionName, Record<string, unknown>>;

export function emptyStore(): StoreFile {
  return {
    patients: {},
    labs: {},
    testPanels: {},
    labOrders: {},
    labResults: {},
  };
}
