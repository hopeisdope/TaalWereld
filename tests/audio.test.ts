import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { cleanUp, encodeWav, normalize, PROCESS_RULES, trimSilence } from '../src/audio/process';
import { DB_NAME, deleteRecording, getRecording, listRecordings, putRecording, clearRecordings } from '../src/storage/recordings';

const RATE = 8000;
function tone(silenceBefore: number, len: number, silenceAfter: number, amp = 0.3): Float32Array {
  const out = new Float32Array(silenceBefore + len + silenceAfter);
  for (let i = 0; i < len; i++) out[silenceBefore + i] = amp * Math.sin(i / 3);
  return out;
}

describe('opname schoonmaken', () => {
  it('knipt stilte weg met een kleine marge', () => {
    const s = tone(4000, 800, 4000);
    const t = trimSilence(s, RATE);
    const pad = PROCESS_RULES.padding * RATE;
    expect(t.length).toBeGreaterThanOrEqual(800);
    expect(t.length).toBeLessThanOrEqual(800 + 2 * pad + 2);
  });

  it('stille opname → niets', () => {
    expect(trimSilence(new Float32Array(1000), RATE).length).toBe(0);
    expect(cleanUp(new Float32Array(1000), RATE)).toBeNull();
  });

  it('kapt af op het maximum', () => {
    const t = trimSilence(tone(0, RATE * 5, 0), RATE);
    expect(t.length).toBeLessThanOrEqual(PROCESS_RULES.maxSeconds * RATE);
  });

  it('normaliseert naar de doelpiek', () => {
    const n = normalize(tone(0, 400, 0, 0.1));
    const peak = Math.max(...[...n].map(Math.abs));
    expect(peak).toBeCloseTo(PROCESS_RULES.peak, 2);
  });

  it('WAV-kop klopt', () => {
    const wav = encodeWav(new Float32Array([0, 0.5, -0.5]), RATE);
    const v = new DataView(wav);
    expect(String.fromCharCode(...new Uint8Array(wav, 0, 4))).toBe('RIFF');
    expect(v.getUint32(24, true)).toBe(RATE);
    expect(v.getUint32(40, true)).toBe(6);
  });
});

describe('opnames in IndexedDB', () => {
  it('bewaren, ophalen, opsommen, wissen — in de eigen database', async () => {
    const data = encodeWav(tone(0, 100, 0), RATE);
    expect(await putRecording({ id: 'b', data, mime: 'audio/wav', createdAt: 'x' })).toBe(true);
    expect(await putRecording({ id: 'd', data, mime: 'audio/wav', createdAt: 'x' })).toBe(true);
    expect((await getRecording('b'))?.mime).toBe('audio/wav');
    expect((await listRecordings()).sort()).toEqual(['b', 'd']);
    await deleteRecording('b');
    expect(await getRecording('b')).toBeNull();
    await clearRecordings();
    expect(await listRecordings()).toEqual([]);
    const dbs = await indexedDB.databases();
    expect(dbs.map((d) => d.name)).toEqual([DB_NAME]);
  });
});
