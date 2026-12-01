import { describe, expect, it } from 'vitest';
import { DEFAULT_CURRICULUM, EDITIONS, known, parseCurriculum, themeNumbers } from '../src/lang/curriculum';
import { GRAPHEMES, grapheme, isGrapheme, sameSound, splitGraphemes, structureOf } from '../src/lang/graphemes';
import { isPure, KEYWORDS, LEXICON, lookup, mirrorWord } from '../src/lang/lexicon';

describe('klanken', () => {
  it('heeft geen dubbele klanken en kent spiegelpartners', () => {
    const ids = GRAPHEMES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(grapheme('b').mirrors).toContain('d');
    expect(grapheme('d').mirrors).toContain('b');
  });

  it('splitst woorden met de langste klank eerst', () => {
    expect(splitGraphemes('doos')).toEqual(['d', 'oo', 's']);
    expect(splitGraphemes('schaap')).toEqual(['sch', 'aa', 'p']);
    expect(splitGraphemes('buik')).toEqual(['b', 'ui', 'k']);
  });

  it('klankgroepen: ei/ij, ou/au en g/ch klinken hetzelfde', () => {
    expect(sameSound('ei', 'ij')).toBe(true);
    expect(sameSound('ou', 'au')).toBe(true);
    expect(sameSound('g', 'ch')).toBe(true);
    expect(sameSound('b', 'd')).toBe(false);
  });
});

describe('Lijn 3-curriculum', () => {
  it('editie 1 volgt het Malmberg-doelenoverzicht (lezen en spellen apart)', () => {
    const t1 = known({ edition: 'e1', theme: 1 });
    expect([...t1.read].sort()).toEqual(['aa', 'd', 'e', 'i', 'k', 'n', 'r', 's']);
    expect([...t1.spell].sort()).toEqual(['aa', 'd', 'i', 'k', 'n', 'r']);
    expect(t1.read.has('b')).toBe(false);
    const t2 = known({ edition: 'e1', theme: 2 });
    expect(t2.read.has('b')).toBe(true);
    expect(t2.spell.has('b')).toBe(true);
    expect(t2.spell.has('t')).toBe(false); // t wordt pas in thema 3 gespeld
    expect(known({ edition: 'e1', theme: 3 }).readStructures.has('mmkm')).toBe(false);
    expect(known({ edition: 'e1', theme: 4 }).spellStructures.has('mmkm')).toBe(true);
    expect(known({ edition: 'e1', theme: 6 }).finalBDInReading).toBe(false);
    expect(known({ edition: 'e1', theme: 7 }).finalBDInReading).toBe(true);
  });

  it('in beide edities komt de d eerder dan de b', () => {
    for (const edition of ['e1', 'nieuw'] as const) {
      const first = (g: string) => themeNumbers(edition).find((t) => known({ edition, theme: t }).read.has(g));
      expect(first('d')!).toBeLessThan(first('b')!);
    }
  });

  it('veilige standaard valt binnen beide edities t/m thema 3', () => {
    const safe = known(DEFAULT_CURRICULUM);
    const e1 = known({ edition: 'e1', theme: 3 });
    const nw = known({ edition: 'nieuw', theme: 3 });
    for (const g of safe.read) {
      expect(e1.read.has(g), g).toBe(true);
      expect(nw.read.has(g), g).toBe(true);
    }
    for (const g of safe.spell) {
      expect(e1.spell.has(g), g).toBe(true);
      expect(nw.spell.has(g), g).toBe(true);
    }
    expect([...safe.readStructures].sort()).toEqual(['km', 'mk', 'mkm']);
  });

  it('alle letters in het curriculum zijn bekende klanken', () => {
    for (const ed of Object.values(EDITIONS)) for (const t of ed.themes) for (const g of [...t.read, ...t.spell]) expect(isGrapheme(g), g).toBe(true);
  });

  it('losse letters aan/uit door de ouder', () => {
    const k = known({ edition: 'e1', theme: 1, extraOn: ['b', 'xyz'], extraOff: ['r'] });
    expect(k.read.has('xyz')).toBe(false);
    expect(k.read.has('b')).toBe(true);
    expect(k.read.has('r')).toBe(false);
  });

  it('kapotte opgeslagen keuze → veilige standaard; onbekend thema → eerste thema', () => {
    expect(parseCurriculum(null)).toEqual(DEFAULT_CURRICULUM);
    expect(parseCurriculum({ edition: 'x' })).toEqual(DEFAULT_CURRICULUM);
    expect(parseCurriculum({ edition: 'e1', theme: 99 })).toEqual({ edition: 'e1', theme: 1 });
    expect(parseCurriculum({ edition: 'nieuw', theme: 2, extraOn: ['b', 3, 'xyz'] })).toEqual({ edition: 'nieuw', theme: 2, extraOn: ['b'], extraOff: [] });
  });
});

describe('woordenlijst', () => {
  it('klanken van elk woord vormen samen het woord en kloppen met de splitsing', () => {
    for (const w of LEXICON) {
      expect(w.graphemes.join(''), w.word).toBe(w.word);
      expect(splitGraphemes(w.word), w.word).toEqual(w.graphemes);
    }
  });

  it('klankzuiver: -eer/-eur/-oor en eind-b/-d zijn het niet (Lijn 3)', () => {
    const W = (word: string) => ({ word, graphemes: splitGraphemes(word) });
    expect(isPure(W('beer'))).toBe(false);
    expect(isPure(W('deur'))).toBe(false);
    expect(isPure(W('boor'))).toBe(false);
    expect(isPure(W('hond'))).toBe(false);
    expect(isPure(W('doos'))).toBe(true);
    expect(isPure(W('dier'))).toBe(true);
  });

  it('alle woorden zijn klankzuiver mkm en hebben b/d alleen vooraan', () => {
    for (const w of LEXICON) {
      expect(isPure(w), w.word).toBe(true);
      expect(structureOf(w.graphemes), w.word).toBe('mkm');
      expect(w.graphemes.slice(1).some((g) => g === 'b' || g === 'd'), w.word).toBe(false);
    }
  });

  it('geen woord dubbel, geen plaatje dubbel', () => {
    const words = LEXICON.map((w) => w.word);
    expect(new Set(words).size).toBe(words.length);
    const pics = LEXICON.flatMap((w) => (w.picture ? [w.picture] : []));
    expect(new Set(pics).size).toBe(pics.length);
  });

  it('kernwoorden staan in de lijst, met plaatje zonder twijfel', () => {
    for (const word of Object.values(KEYWORDS)) {
      const w = lookup(word)!;
      expect(w.picture, word).toBeTruthy();
      expect(w.pictureDoubt, word).toBeFalsy();
    }
    expect(lookup(KEYWORDS.d)!.graphemes[0]).toBe('d');
    expect(lookup(KEYWORDS.b)!.graphemes[0]).toBe('b');
  });

  it('spiegelwoord: doos ↔ boos', () => {
    expect(mirrorWord(lookup('doos')!)?.word).toBe('boos');
    expect(mirrorWord(lookup('boos')!)?.word).toBe('doos');
    expect(mirrorWord(lookup('boom')!)).toBeUndefined();
  });

  it('elk woord is in minstens één thema te lezen', () => {
    const all = known({ edition: 'e1', theme: 6 });
    for (const w of LEXICON) expect(w.graphemes.every((g) => all.read.has(g)), w.word).toBe(true);
  });
});
