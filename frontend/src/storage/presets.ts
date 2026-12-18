import type { Distribution } from '@/algorithms/data';
import type { SortingAlgorithm } from '@/algorithms/sorting';

export interface PresetInput {
  name: string;
  algorithm: SortingAlgorithm;
  size: number;
  distribution: Distribution;
  speed: number;
}

export interface Preset extends PresetInput {
  id: number;
  createdAt: string;
  updatedAt: string;
}

const DB_NAME = 'Algorithmus_Visualizer';
const STORE = 'presets';

/** Opens the IndexedDB database and creates the object store on first use. */
export function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      store.createIndex('algorithm', 'algorithm', { unique: false });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** Creates a preset and returns it with its generated id. */
export async function createPreset(input: PresetInput): Promise<Preset> {
  const now = new Date().toISOString();
  const record = { ...input, createdAt: now, updatedAt: now };
  const id = await withStore('readwrite', (s) => s.add(record));
  return { ...record, id: Number(id) };
}

/** Returns all presets, newest first. */
export async function listPresets(): Promise<Preset[]> {
  const all = await withStore<Preset[]>('readonly', (s) => s.getAll());
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
}

/** Returns a single preset or undefined. */
export function getPreset(id: number): Promise<Preset | undefined> {
  return withStore<Preset | undefined>('readonly', (s) => s.get(id));
}

/** Updates fields of an existing preset. */
export async function updatePreset(id: number, patch: Partial<PresetInput>): Promise<Preset> {
  const existing = await getPreset(id);
  if (!existing) throw new Error(`Preset ${id} not found`);
  const next = { ...existing, ...patch, id, updatedAt: new Date().toISOString() };
  await withStore('readwrite', (s) => s.put(next));
  return next;
}

/** Deletes a preset. */
export async function deletePreset(id: number): Promise<void> {
  await withStore('readwrite', (s) => s.delete(id));
}

/** Deletes all presets. */
export async function clearPresets(): Promise<void> {
  await withStore('readwrite', (s) => s.clear());
}
