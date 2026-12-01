/**
 * Klanken laten horen en (in het oudergedeelte) opnemen.
 *
 * - Een losse klank (/b/, /d/) komt alleen uit een opname van een ouder (IndexedDB).
 * - Zonder opname: het kernwoord via de iPad-stem ("doos"), nooit de letter zelf.
 * - Opnames spelen af via Web Audio (zelfde kanaal als de effecten). De iPad-stem is een
 *   tweede kanaal; met de stil-schakelaar aan kan het ene wel klinken en het andere niet.
 */
import { cleanUp } from '../audio/process';
import { getRecording, putRecording } from '../storage/recordings';
import { audioContext, soundEnabled } from './sound';
import { speak } from './speech';

const decoded = new Map<string, AudioBuffer>();

/** Vergeet een gecachte opname (na opnieuw opnemen of wissen). */
export function forgetKlank(id: string): void {
  decoded.delete(id);
}

/** Speel de opname van klank `id`. Geeft false als er geen (afspeelbare) opname is. */
export async function playKlank(id: string): Promise<boolean> {
  if (!soundEnabled()) return false;
  const ctx = audioContext();
  if (!ctx) return false;
  let buffer = decoded.get(id);
  if (!buffer) {
    const rec = await getRecording(id);
    if (!rec) return false;
    try {
      buffer = await ctx.decodeAudioData(rec.data.slice(0));
      decoded.set(id, buffer);
    } catch {
      return false;
    }
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start();
  return true;
}

/** Klank `id` als opname, anders het kernwoord via de stem (nooit de letternaam). */
export async function playKlankOrKeyword(id: string, keyword: string): Promise<void> {
  if (!(await playKlank(id))) speak(keyword);
}

/** Is opnemen op dit apparaat mogelijk? */
export function canRecord(): boolean {
  return typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

function pickMime(): string | undefined {
  for (const m of ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      /* oudere Safari */
    }
  }
  return undefined;
}

export interface Recorder {
  stop(): Promise<'saved' | 'silent' | 'failed'>;
  /** Afbreken zonder bewaren; microfoon meteen uit. */
  cancel(): void;
}

/**
 * Start een opname van klank `id`. `stop()` maakt hem schoon (stilte weg, volume gelijk),
 * bewaart hem als WAV in IndexedDB en geeft het resultaat. Microfoon alleen hier, nooit
 * in het kinddeel.
 */
export async function startRecording(id: string): Promise<Recorder | null> {
  if (!canRecord()) return null;
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true } });
  } catch {
    return null;
  }
  const release = () => stream.getTracks().forEach((t) => t.stop());
  const mime = pickMime();
  let rec: MediaRecorder;
  try {
    rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    rec.start();
  } catch {
    release();
    return null;
  }
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  return {
    cancel: () => {
      rec.onstop = null;
      rec.ondataavailable = null;
      try {
        if (rec.state !== 'inactive') rec.stop();
      } catch {
        /* al gestopt */
      }
      release();
    },
    stop: () =>
      new Promise((resolve) => {
        rec.onstop = async () => {
          release();
          const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/mp4' });
          const raw = await blob.arrayBuffer();
          const ctx = audioContext();
          let data: ArrayBuffer = raw;
          let type = blob.type;
          if (ctx) {
            try {
              const audio = await ctx.decodeAudioData(raw.slice(0));
              const wav = cleanUp(audio.getChannelData(0), audio.sampleRate);
              if (!wav) return resolve('silent');
              data = wav;
              type = 'audio/wav';
            } catch {
              /* ruw bewaren */
            }
          }
          forgetKlank(id);
          const ok = await putRecording({ id, data, mime: type, createdAt: new Date().toISOString() });
          resolve(ok ? 'saved' : 'failed');
        };
        rec.stop();
      }),
  };
}
