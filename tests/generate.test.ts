import { describe, expect, it } from 'vitest';
import { DEFAULT_CURRICULUM, known } from '../src/lang/curriculum';
import {
  answerKey,
  answerSide,
  binarySequence,
  buildRound,
  counts,
  hearPool,
  maxPlayableStep,
  orderOk,
  ORDER_RULES,
  readPool,
  type BdTask,
  type Side,
  type Step,
} from '../src/lang/generate';
import { lookup } from '../src/lang/lexicon';

/** Kleine deterministische rng (mulberry32). */
function rngFrom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SAFE = known(DEFAULT_CURRICULUM);

describe('volgorde-regels', () => {
  it('orderOk: hoogstens 3 gelijk en hoogstens 3 wissels op rij', () => {
    expect(orderOk(['b', 'b', 'b'])).toBe(true);
    expect(orderOk(['b', 'b', 'b', 'b'])).toBe(false);
    expect(orderOk(['b', 'd', 'b', 'd'])).toBe(true);
    expect(orderOk(['b', 'd', 'b', 'd', 'b'])).toBe(false);
  });

  it('1000 reeksen: gebalanceerd en geldig, ook over de grens met de vorige ronde', () => {
    const rng = rngFrom(1);
    let tail: ('b' | 'd')[] = [];
    for (let i = 0; i < 1000; i++) {
      const n = 3 + (i % 6);
      const seq = binarySequence<'b' | 'd'>(n, ['b', 'd'], rng, tail);
      expect(seq).toHaveLength(n);
      const b = seq.filter((x) => x === 'b').length;
      expect(Math.abs(b - (n - b))).toBeLessThanOrEqual(1);
      expect(orderOk([...tail, ...seq])).toBe(true);
      tail = seq.slice(-4);
    }
  });
});

const steps: Step[] = [1, 2, 3, 4, 5];

describe('rondes in het bed', () => {
  it('elke stap: 1000 rondes zonder herhaling van hetzelfde antwoord (stap 1–3) of met de volgorde-regels (stap 4–5)', () => {
    const all = known({ edition: 'e1', theme: 6 });
    for (const step of steps) {
      const rng = rngFrom(step * 7);
      let keys: string[] = [];
      let sides: Side[] = [];
      let words: string[] = [];
      for (let r = 0; r < 1000; r++) {
        const round = buildRound(step, 7, { known: all, rng, previousKeys: keys, previousSides: sides, previousWords: words });
        const roundKeys = round.map(answerKey);
        const seq = [...keys.slice(-4), ...roundKeys];
        if (step <= 3) for (let i = 1; i < seq.length; i++) expect(seq[i], `stap ${step}`).not.toBe(seq[i - 1]);
        else {
          expect(orderOk(seq)).toBe(true);
          const sideSeq = [...sides.slice(-4), ...round.map((t) => answerSide(t)!)];
          expect(orderOk(sideSeq)).toBe(true);
        }
        keys = seq.slice(-4);
        sides = [...sides, ...round.flatMap((t) => (answerSide(t) ? [answerSide(t)!] : []))].slice(-4);
        words = round.flatMap((t) => (t.kind === 'hear' || t.kind === 'read' ? [t.word] : [])).slice(-2);
      }
    }
  });

  it('stap 1: alleen d zoeken, 2–4 keer, tussen letters die er niet op lijken', () => {
    const rng = rngFrom(3);
    for (const t of buildRound(1, 50, { known: SAFE, rng })) {
      expect(t.kind).toBe('hunt');
      if (t.kind !== 'hunt') continue;
      expect(t.target).toBe('d');
      expect(t.tiles).toHaveLength(ORDER_RULES.huntTiles);
      expect(t.answer.length).toBeGreaterThanOrEqual(2);
      expect(t.answer.length).toBeLessThanOrEqual(4);
      t.tiles.forEach((g, i) => expect(g === 'd').toBe(t.answer.includes(i)));
      for (const g of t.tiles) expect(['b', 'p', 'q', 'g', 'a', 'o', 'l', 'h']).not.toContain(g);
    }
  });

  it('stap 2: alleen b zoeken (nooit een d in beeld)', () => {
    for (const t of buildRound(2, 50, { known: SAFE, rng: rngFrom(4) })) {
      if (t.kind !== 'hunt') throw new Error('verkeerde soort');
      expect(t.target).toBe('b');
      expect(t.tiles).not.toContain('d');
    }
  });

  it('stap 3: nooit alle tegels dezelfde letter', () => {
    for (const t of buildRound(3, 200, { known: SAFE, rng: rngFrom(5) })) {
      if (t.kind !== 'sort') throw new Error('verkeerde soort');
      expect(t.tiles).toContain('b');
      expect(t.tiles).toContain('d');
    }
  });

  it('stap 4 (luisteren): b/d altijd vooraan, nooit achteraan, alleen spellingletters — ook na thema 7', () => {
    for (const k of [SAFE, known({ edition: 'e1', theme: 7 })]) {
      const pool = hearPool(k);
      for (const w of [...pool.b, ...pool.d]) {
        expect(['b', 'd']).toContain(w.graphemes[0]);
        expect(['b', 'd']).not.toContain(w.graphemes[w.graphemes.length - 1]);
        expect(w.graphemes.every((g) => k.spell.has(g)), w.word).toBe(true);
      }
    }
    for (const t of buildRound(4, 60, { known: SAFE, rng: rngFrom(6) }) as BdTask[]) {
      if (t.kind !== 'hear') throw new Error('verkeerde soort');
      expect(t.word.startsWith(t.answer)).toBe(true);
      expect([...t.choices].sort()).toEqual(['b', 'd']);
    }
  });

  it('stap 5 (lezen): doelwoord met plaatje, afleider = het spiegelwoord, beide binnen de leesset', () => {
    const pool = readPool(SAFE);
    expect(pool.b.length).toBeGreaterThan(0);
    expect(pool.d.length).toBeGreaterThan(0);
    for (const t of buildRound(5, 60, { known: SAFE, rng: rngFrom(8) })) {
      if (t.kind !== 'read') throw new Error('verkeerde soort');
      const [a, b] = t.choices;
      expect(t.choices).toContain(t.answer);
      expect(a.slice(1)).toBe(b.slice(1));
      expect(new Set([a[0], b[0]])).toEqual(new Set(['b', 'd']));
      expect(lookup(t.answer)?.picture).toBeTruthy();
      for (const w of t.choices) expect(lookup(w)!.graphemes.every((g) => SAFE.read.has(g)), w).toBe(true);
    }
  });

  it('twijfelachtige plaatjes (dak) zijn pas doelwoord na goedkeuring door de ouder', () => {
    const all = known({ edition: 'e1', theme: 6 });
    const words = (approved: string[]) => [...readPool(all, approved).b, ...readPool(all, approved).d].map((w) => w.word);
    expect(words([])).not.toContain('dak');
    expect(words(['dak'])).toContain('dak');
  });
});

describe('welke stap kan met de ingestelde letters', () => {
  it('zonder d (instapweek) of zonder bekende afleiders: niets', () => {
    expect(maxPlayableStep(known({ edition: 'nieuw', theme: 0 }))).toBe(0);
    expect(maxPlayableStep(known({ edition: 'e1', theme: 1, extraOff: ['d'] }))).toBe(0);
  });

  it('zonder b in het thema alleen stap 1', () => {
    expect(maxPlayableStep(known({ edition: 'e1', theme: 1 }))).toBe(1);
    expect(maxPlayableStep(known({ edition: 'nieuw', theme: 1 }))).toBe(1);
  });

  it('afleiders bij het zoeken komen alleen uit de bekende letters', () => {
    const k = known({ edition: 'e1', theme: 1 });
    for (const t of buildRound(1, 30, { known: k, rng: rngFrom(9) })) {
      if (t.kind !== 'hunt') throw new Error('verkeerde soort');
      for (const g of t.tiles) expect(k.read.has(g), g).toBe(true);
    }
  });

  it('stap 4/5 pas met minstens 2 woorden per letter (editie 1 thema 2: alleen "doos" → stap 3)', () => {
    expect(maxPlayableStep(known({ edition: 'e1', theme: 2 }))).toBe(3);
    for (const edition of ['e1', 'nieuw'] as const)
      for (let theme = 0; theme <= 8; theme++) {
        const k = known({ edition, theme });
        const max = maxPlayableStep(k);
        if (max >= 4) {
          expect(hearPool(k).b.length).toBeGreaterThanOrEqual(2);
          expect(hearPool(k).d.length).toBeGreaterThanOrEqual(2);
        }
        if (max >= 5) {
          expect(readPool(k).b.length).toBeGreaterThanOrEqual(2);
          expect(readPool(k).d.length).toBeGreaterThanOrEqual(2);
        }
      }
  });

  it('een stap zonder woorden geeft een duidelijke fout i.p.v. een crash', () => {
    expect(() => buildRound(4, 3, { known: known({ edition: 'e1', theme: 1 }), rng: rngFrom(1) })).toThrow(/woorden/);
  });

  it('b wel gelezen maar nog niet gespeld (nieuwe editie, thema 2): tot en met stap 3', () => {
    expect(maxPlayableStep(known({ edition: 'nieuw', theme: 2 }))).toBe(3);
  });

  it('veilige standaard en editie 1 thema 3+: alle vijf stappen', () => {
    expect(maxPlayableStep(SAFE)).toBe(5);
    expect(maxPlayableStep(known({ edition: 'e1', theme: 3 }))).toBe(5);
  });
});

describe('tweede lettervorm (stap 5)', () => {
  it('elke derde leesopdracht in de tweede vorm, nooit de eerste', () => {
    const forms = buildRound(5, 9, { known: SAFE, rng: rngFrom(12) }).map((t) => (t.kind === 'read' ? t.form : 0));
    expect(forms).toEqual([1, 1, 2, 1, 1, 2, 1, 1, 2]);
  });

  it('met voordoen en zelf proberen vooraf: geteld vanaf de eerste opdracht die meetelt', () => {
    const forms = buildRound(5, 8, { known: SAFE, rng: rngFrom(13), leadIn: 2 }).map((t) => (t.kind === 'read' ? t.form : 0));
    expect(forms).toEqual([1, 1, 1, 1, 2, 1, 1, 2]);
  });
});

describe('overtrekken (stap 1–2)', () => {
  it('een ronde in stap 1–2 sluit af met overtrekken van dezelfde letter; telt niet mee', () => {
    for (const [step, letter] of [[1, 'd'], [2, 'b']] as const) {
      const round = buildRound(step, 6, { known: SAFE, rng: rngFrom(3), withTrace: true });
      expect(round).toHaveLength(7);
      expect(round[6]).toEqual({ kind: 'trace', letter });
      expect(counts(round[6])).toBe(false);
      expect(round.slice(0, 6).every(counts)).toBe(true);
    }
  });

  it('zonder withTrace of in stap 3–5 geen overtrekken', () => {
    expect(buildRound(1, 6, { known: SAFE, rng: rngFrom(3) }).some((t) => t.kind === 'trace')).toBe(false);
    expect(buildRound(3, 6, { known: SAFE, rng: rngFrom(3), withTrace: true }).some((t) => t.kind === 'trace')).toBe(false);
  });
});
