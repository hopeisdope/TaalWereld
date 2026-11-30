import { describe, expect, it } from 'vitest';
import { APP_ID, BACKUP_KEY, createLocalStorage, KEY, KEY_PREFIX, migrate, SCHEMA_VERSION } from '../src/storage/storage';

function memoryStore() {
  const m = new Map<string, string>();
  return {
    map: m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}
const data = (n: number) => ({ progress: { n }, updatedAt: 'x' });

describe('opslag', () => {
  it('slaat op en laadt terug (heropenen na afsluiten)', () => {
    const store = memoryStore();
    expect(createLocalStorage(store).save(data(1))).toBe(true);
    expect(createLocalStorage(store).load()).toEqual({ app: APP_ID, schemaVersion: SCHEMA_VERSION, ...data(1) });
  });

  it('werkt zonder beschikbare opslag en meldt dat opslaan niet lukt', () => {
    const s = createLocalStorage(null);
    expect(s.save(data(1))).toBe(false);
    expect(s.load()).toBeNull();
    expect(s.status().lastSaveOk).toBe(false);
  });

  it('opslag vol of geblokkeerd: geen crash, status zegt het', () => {
    const store = { ...memoryStore(), setItem: () => { throw new Error('QuotaExceededError'); } };
    const s = createLocalStorage(store);
    expect(s.save(data(1))).toBe(false);
    expect(s.status().lastSaveOk).toBe(false);
  });

  it('kapotte data zonder reservekopie: opnieuw beginnen, kapotte data apart bewaard', () => {
    const store = memoryStore();
    store.setItem(KEY, '{kapot');
    const s = createLocalStorage(store);
    expect(s.load()).toBeNull();
    expect(s.status().recovered).toBe('reset');
    expect(store.map.get(`${KEY_PREFIX}corrupt`)).toBe('{kapot');
  });

  it('kapotte data met reservekopie: herstel uit de reservekopie', () => {
    const store = memoryStore();
    const s = createLocalStorage(store);
    s.save(data(1));
    s.save(data(2)); // de vorige stand gaat naar de reservekopie
    store.setItem(KEY, '{kapot');
    const again = createLocalStorage(store);
    expect(again.load()?.progress).toEqual({ n: 1 });
    expect(again.status().recovered).toBe('backup');
  });

  it('nieuwer of onbekend schema wordt niet ingelezen', () => {
    expect(migrate({ app: APP_ID, schemaVersion: SCHEMA_VERSION + 1, progress: {} })).toBeNull();
    expect(migrate(null)).toBeNull();
    expect(migrate('tekst')).toBeNull();
  });
});

describe('naast RekenWereld op dezelfde origin', () => {
  const rekenwereld = JSON.stringify({ schemaVersion: 1, progress: { bos: 3 }, updatedAt: 'x' });

  it('leest nooit data van een andere app in, ook niet met hetzelfde schema', () => {
    expect(migrate({ schemaVersion: SCHEMA_VERSION, progress: {}, updatedAt: 'x' })).toBeNull();
    expect(migrate({ app: 'rekenwereld', schemaVersion: SCHEMA_VERSION, progress: {} })).toBeNull();
  });

  it('opslaan, laden, herstellen en wissen raken alleen taalwereld:-sleutels', () => {
    const store = memoryStore();
    store.setItem('rekenwereld:v1', rekenwereld);
    store.setItem('rekenwereld:backup', rekenwereld);
    const touched = new Set<string>();
    const spy = {
      getItem: store.getItem,
      setItem: (k: string, v: string) => { touched.add(k); store.setItem(k, v); },
      removeItem: (k: string) => { touched.add(k); store.removeItem(k); },
    };
    const s = createLocalStorage(spy);
    s.save(data(1));
    s.save(data(2));
    spy.setItem(KEY, '{kapot');
    createLocalStorage(spy).load();
    s.clear();
    for (const k of touched) expect(k.startsWith(KEY_PREFIX)).toBe(true);
    expect(store.map.get('rekenwereld:v1')).toBe(rekenwereld);
    expect(store.map.get('rekenwereld:backup')).toBe(rekenwereld);
    expect(store.map.has(KEY)).toBe(false);
    expect(store.map.has(BACKUP_KEY)).toBe(false);
  });
});
