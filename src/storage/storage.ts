/**
 * Opslag van voortgang en instellingen in localStorage.
 *
 * LET OP: TaalWereld draait op dezelfde origin als RekenWereld (hopeisdope.github.io),
 * dus beide apps delen localStorage. Deze module raakt alleen sleutels met het prefix
 * `taalwereld:` aan en roept nooit `localStorage.clear()` aan.
 */

/** Versie van het opgeslagen schema; ophogen bij een migratie. */
export const SCHEMA_VERSION = 1;
/** Kenmerk in de data zelf, zodat data van een andere app nooit wordt ingelezen. */
export const APP_ID = 'taalwereld';
/** Alle sleutels van deze app beginnen hiermee. */
export const KEY_PREFIX = 'taalwereld:';
/** De sleutel blijft gelijk over versies heen; de versie staat in de data. */
export const KEY = `${KEY_PREFIX}v1`;
/** Kopie van de vorige goede stand, voor herstel als de hoofdsleutel kapot is. */
export const BACKUP_KEY = `${KEY_PREFIX}backup`;
export const CORRUPT_KEY = `${KEY_PREFIX}corrupt`;

export interface SaveData {
  app: typeof APP_ID;
  schemaVersion: number;
  /** Ingevuld door de spelstatus-module; hier bewust generiek. */
  progress: Record<string, unknown>;
  settings?: Record<string, unknown>;
  updatedAt: string;
}

export interface StorageStatus {
  /** Lukte de laatste poging tot opslaan? */
  lastSaveOk: boolean;
  /** Wat er bij het laden gebeurde: niets bijzonders, hersteld uit reservekopie, of opnieuw begonnen. */
  recovered: 'none' | 'backup' | 'reset';
}

export interface Storage {
  load(): SaveData | null;
  /** Geeft false als opslaan niet lukte (vol, privé-modus, geblokkeerd). */
  save(data: Omit<SaveData, 'app' | 'schemaVersion'>): boolean;
  clear(): void;
  status(): StorageStatus;
}

type KV = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Zet oudere opgeslagen data om naar het huidige schema; onbekend, vreemd of nieuwer → null. */
export function migrate(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  if (d.app !== APP_ID) return null;
  if (!d.progress || typeof d.progress !== 'object') return null;
  if (d.schemaVersion === SCHEMA_VERSION) return d as unknown as SaveData;
  return null;
}

/**
 * localStorage-implementatie die nooit gooit (privé-modus, volle opslag) en
 * zichzelf herstelt: kapotte data → reservekopie → anders schoon beginnen.
 * Kapotte data wordt niet stil overschreven maar apart bewaard.
 */
export function createLocalStorage(store: KV | null = safeLocalStorage()): Storage {
  let lastSaveOk = true;
  let recovered: StorageStatus['recovered'] = 'none';

  const read = (key: string): SaveData | null => {
    try {
      const raw = store?.getItem(key);
      return raw ? migrate(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  };

  return {
    load() {
      let hasMain: boolean;
      try {
        hasMain = !!store?.getItem(KEY);
      } catch {
        return null;
      }
      const main = read(KEY);
      if (main) return main;
      const backup = read(BACKUP_KEY);
      if (hasMain) {
        try {
          store?.setItem(CORRUPT_KEY, store.getItem(KEY) ?? '');
        } catch {
          /* niet erg */
        }
        recovered = backup ? 'backup' : 'reset';
      }
      return backup;
    },
    save(data) {
      try {
        const previous = store?.getItem(KEY);
        if (previous && read(KEY)) store?.setItem(BACKUP_KEY, previous);
        const full: SaveData = { app: APP_ID, schemaVersion: SCHEMA_VERSION, ...data };
        store?.setItem(KEY, JSON.stringify(full));
        lastSaveOk = !!store;
      } catch {
        // Opslag vol of geblokkeerd: het spel blijft werken, alleen niet bewaard.
        lastSaveOk = false;
      }
      return lastSaveOk;
    },
    clear() {
      // Alleen de eigen sleutels; nooit localStorage.clear() (dat wist ook RekenWereld).
      for (const key of [KEY, BACKUP_KEY, CORRUPT_KEY]) {
        try {
          store?.removeItem(key);
        } catch {
          /* negeren */
        }
      }
      recovered = 'none';
    },
    status() {
      return { lastSaveOk, recovered };
    },
  };
}

function safeLocalStorage(): KV | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
