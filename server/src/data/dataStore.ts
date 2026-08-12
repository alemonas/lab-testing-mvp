import path from 'node:path';
import { JsonDataStore } from './jsonDataStore.js';

const DB_PATH = path.resolve(import.meta.dirname, 'db.json');

export const dataStore = new JsonDataStore(DB_PATH);
