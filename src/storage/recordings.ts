/**
 * Klank-opnames van een ouder in IndexedDB (database `taalwereld`, los van RekenWereld op
 * dezelfde origin). Alleen op het apparaat; nooit naar een server, nooit in de repo.
 * Alle functies gooien nooit: zonder IndexedDB (privé-venster) werkt de app gewoon met
 * kernwoorden.
 */

export const DB_NAME = 'taalwereld';
/** Ophogen bij een nieuwe store of index; migratie in `onupgradeneeded`. */
export const DB_VERSION = 1;
const STORE = 'klanken';

export interface Recording {
  /** De klank, bv. 'b', 'd', 'oo'. */
  id: string;
  data: ArrayBuffer;
  mime: string;
  createdAt: string;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function idb(): IDBFactory | null {
  try {
    return globalThis.indexedDB ?? null;
  } catch {
    return null;
  }
}

function open(): Promise<IDBDatabase | null> {
  dbPromise ??= new Promise((resolve) => {
    const factory = idb();
    if (!factory) return resolve(null);
    let req: IDBOpenDBRequest;
    try {
      req = factory.open(DB_NAME, DB_VERSION);
    } catch {
      return resolve(null);
    }
    req.onupgradeneeded = (e) => {
      const db = req.result;
      // Migraties per versie; versie 1 = eerste store.
      if (e.oldVersion < 1) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return open().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) return resolve(null);
        try {
          const req = fn(db.transaction(STORE, mode).objectStore(STORE));
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      }),
  );
}

export async function getRecording(id: string): Promise<Recording | null> {
  const r = await run<Recording | undefined>('readonly', (s) => s.get(id));
  return r ?? null;
}

/** Geeft false als bewaren niet lukte. */
export async function putRecording(rec: Recording): Promise<boolean> {
  return (await run('readwrite', (s) => s.put(rec))) !== null;
}

export async function deleteRecording(id: string): Promise<void> {
  await run('readwrite', (s) => s.delete(id));
}

export async function listRecordings(): Promise<string[]> {
  const keys = await run<IDBValidKey[]>('readonly', (s) => s.getAllKeys());
  return (keys ?? []).map(String);
}

/** Alle opnames wissen (alleen de eigen database). */
export async function clearRecordings(): Promise<void> {
  await run('readwrite', (s) => s.clear());
}

/** Alleen voor tests: verbinding vergeten. */
export function resetConnectionForTests(): void {
  dbPromise = null;
}
