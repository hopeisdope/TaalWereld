/**
 * Een klank-opname netjes maken: stilte vooraan en achteraan weg, volume gelijk trekken,
 * en als WAV bewaren (speelt overal af, ook als het opnameformaat van iOS lastig is).
 * Puur: werkt op getallen, geen DOM of Web Audio.
 */

export const PROCESS_RULES = {
  /** Onder deze waarde (t.o.v. de piek) telt een stukje als stilte. */
  silenceRatio: 0.08,
  /** Marge rond de klank in seconden, zodat een plof (/b/, /d/) niet wordt afgeknipt. */
  padding: 0.04,
  /** Doelpiek na normaliseren. */
  peak: 0.9,
  /** Een klank is hooguit zo lang (s); langer wordt afgekapt. */
  maxSeconds: 2,
} as const;

/** Knip stilte weg aan begin en eind. Lege of geheel stille opname → lege array. */
export function trimSilence(samples: Float32Array, sampleRate: number): Float32Array {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  if (peak < 1e-4) return new Float32Array(0);
  const threshold = peak * PROCESS_RULES.silenceRatio;
  let start = 0;
  while (start < samples.length && Math.abs(samples[start]) < threshold) start++;
  let end = samples.length - 1;
  while (end > start && Math.abs(samples[end]) < threshold) end--;
  const pad = Math.round(PROCESS_RULES.padding * sampleRate);
  const from = Math.max(0, start - pad);
  const to = Math.min(samples.length, end + 1 + pad, from + Math.round(PROCESS_RULES.maxSeconds * sampleRate));
  return samples.slice(from, to);
}

/** Schaal zodat de piek op `PROCESS_RULES.peak` komt. */
export function normalize(samples: Float32Array): Float32Array {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  if (peak < 1e-4) return samples.slice();
  const gain = PROCESS_RULES.peak / peak;
  return samples.map((s) => s * gain);
}

/** 16-bit mono PCM WAV. */
export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const text = (offset: number, s: string) => [...s].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return buffer;
}

/** Alles samen: geeft null als er niets te horen was. */
export function cleanUp(samples: Float32Array, sampleRate: number): ArrayBuffer | null {
  const trimmed = trimSilence(samples, sampleRate);
  if (!trimmed.length) return null;
  return encodeWav(normalize(trimmed), sampleRate);
}
