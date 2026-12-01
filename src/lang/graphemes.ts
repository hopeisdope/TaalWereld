/**
 * Klanken (grafemen) zoals Lijn 3 ze aanbiedt. Puur: geen DOM.
 *
 * Een grafeem is één klank met één of meer letters: 'b', 'oo', 'sch'.
 * Spiegelpartners (b↔d, b↔p) en klankgroepen (letters die hetzelfde klinken)
 * staan hier, zodat de generator er rekening mee kan houden.
 */

export type GraphemeKind = 'klinker' | 'medeklinker';

export interface Grapheme {
  id: string;
  kind: GraphemeKind;
  /** Letters die er (gespiegeld) op lijken en dus als afleider of oefenpaar dienen. */
  mirrors?: readonly string[];
  /** Klinkt hetzelfde als deze andere grafemen (ei/ij, ou/au, g/ch). */
  soundGroup?: string;
}

const K = (id: string, extra: Partial<Grapheme> = {}): Grapheme => ({ id, kind: 'klinker', ...extra });
const M = (id: string, extra: Partial<Grapheme> = {}): Grapheme => ({ id, kind: 'medeklinker', ...extra });

export const GRAPHEMES: readonly Grapheme[] = [
  // klinkers
  K('a'), K('e'), K('i'), K('o'), K('u'),
  K('aa'), K('ee'), K('oo'), K('uu'),
  K('ie'), K('oe'), K('eu'), K('ui'),
  K('ei', { soundGroup: 'ei' }), K('ij', { soundGroup: 'ei' }),
  K('ou', { soundGroup: 'ou' }), K('au', { soundGroup: 'ou' }),
  // medeklinkers
  M('b', { mirrors: ['d', 'p'] }), M('d', { mirrors: ['b'] }), M('p', { mirrors: ['b'] }),
  M('f'), M('g', { soundGroup: 'g' }), M('ch', { soundGroup: 'g' }), M('h'), M('j'), M('k'),
  M('l'), M('m'), M('n'), M('r'), M('s'), M('t'), M('v'), M('w'), M('z'),
  M('sch'), M('ng'), M('nk'),
  M('c'), M('q'), M('x'), M('y'),
];

const BY_ID = new Map(GRAPHEMES.map((g) => [g.id, g]));

export function grapheme(id: string): Grapheme {
  const g = BY_ID.get(id);
  if (!g) throw new Error(`Onbekende klank: ${id}`);
  return g;
}

export function isGrapheme(id: string): boolean {
  return BY_ID.has(id);
}

/** Langste eerst, zodat 'sch' vóór 's' en 'oo' vóór 'o' wordt herkend. */
const LONGEST_FIRST = [...GRAPHEMES].map((g) => g.id).sort((a, b) => b.length - a.length);

/**
 * Splits een klankzuiver woord in klanken (langste match eerst).
 * Alleen voor controle van de woordenlijst: elk woord in de lijst heeft zijn
 * klanken expliciet, omdat Nederlands niet altijd zo eenvoudig te splitsen is.
 */
export function splitGraphemes(word: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < word.length) {
    const id = LONGEST_FIRST.find((g) => word.startsWith(g, i));
    if (!id) throw new Error(`Kan '${word}' niet splitsen bij '${word.slice(i)}'`);
    out.push(id);
    i += id.length;
  }
  return out;
}

/** Twee grafemen klinken hetzelfde (ei/ij, ou/au, g/ch). */
export function sameSound(a: string, b: string): boolean {
  if (a === b) return true;
  const ga = BY_ID.get(a)?.soundGroup;
  return !!ga && ga === BY_ID.get(b)?.soundGroup;
}

/** Woordstructuur: m = medeklinker(klank), k = klinker(klank). 'doos' → 'mkm'. */
export function structureOf(graphemes: readonly string[]): string {
  return graphemes.map((g) => (grapheme(g).kind === 'klinker' ? 'k' : 'm')).join('');
}
