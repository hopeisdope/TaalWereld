/**
 * Woordenlijst. Puur: geen DOM. Elk woord heeft zijn klanken expliciet.
 *
 * `picture` verwijst naar een plaatje in `presentation/pictures.ts` (eigen SVG of emoji).
 * `pictureDoubt`: het plaatje roept mogelijk een ander woord op ('dak' → "huis",
 * 'bek' → "snavel"). Zo'n woord is pas doelwoord in een leesopdracht als de ouder het plaatje
 * heeft goedgekeurd; als afleider of in een luisteropdracht (woord wordt gezegd) mag het wel.
 * ('bek' en 'buik' hebben voorlopig geen plaatje: een bek wordt "snavel", een buik is lastig te tekenen.)
 * Woorden zonder plaatje zijn alleen afleider (het spiegelwoord in een minimaal paar).
 *
 * Fase 1: alleen woorden voor de b/d-hoek. De lijst groeit per fase.
 */

export interface Word {
  word: string;
  graphemes: readonly string[];
  picture?: string;
  pictureDoubt?: boolean;
}

const w = (word: string, graphemes: string, picture?: string, pictureDoubt = false): Word => ({
  word,
  graphemes: graphemes.split(' '),
  ...(picture ? { picture } : {}),
  ...(pictureDoubt ? { pictureDoubt } : {}),
});

export const LEXICON: readonly Word[] = [
  // d vooraan
  w('doos', 'd oo s', 'doos'),
  w('dak', 'd a k', 'dak', true),
  w('das', 'd a s', 'das'),
  w('dam', 'd a m', 'dam', true),
  w('duim', 'd ui m', 'duim'),
  w('duif', 'd ui f', 'duif'),
  w('doek', 'd oe k'),
  w('dal', 'd a l'),
  w('dus', 'd u s'),
  w('dot', 'd o t'),
  w('dek', 'd e k'),
  w('duik', 'd ui k'),
  // b vooraan
  w('bal', 'b a l', 'bal'),
  w('boos', 'b oo s', 'boos'),
  w('boom', 'b oo m', 'boom'),
  w('boot', 'b oo t', 'boot'),
  w('bus', 'b u s', 'bus'),
  w('bel', 'b e l', 'bel'),
  w('bot', 'b o t', 'bot'),
  w('boek', 'b oe k', 'boek'),
  w('bek', 'b e k'),
  w('buik', 'b ui k'),
  w('bak', 'b a k'),
  w('bas', 'b a s'),
  // p (later, als derde tegel)
  w('pop', 'p o p', 'pop'),
];

const BY_WORD = new Map(LEXICON.map((x) => [x.word, x]));

export function lookup(word: string): Word | undefined {
  return BY_WORD.get(word);
}

/** Het kernwoord per letter: plaatje + gesproken woord als er geen klank-opname is. */
export const KEYWORDS: Readonly<Record<'b' | 'd' | 'p', string>> = { d: 'doos', b: 'bal', p: 'pop' };

/** Het woord met de spiegelletter vooraan (doos → boos), als dat in de lijst staat. */
export function mirrorWord(word: Word): Word | undefined {
  const [first, ...rest] = word.graphemes;
  const other = first === 'b' ? 'd' : first === 'd' ? 'b' : null;
  return other ? lookup([other, ...rest].join('')) : undefined;
}

/**
 * Klankzuiver: je schrijft wat je hoort. Niet klankzuiver zijn o.a. ee/eu/oo vóór r
 * (beer, deur, boor: Lijn 3 noemt -eer, -eur, -oor apart) en een eind-b/-d (web, hond).
 */
export function isPure(word: Word): boolean {
  const g = word.graphemes;
  for (let i = 0; i + 1 < g.length; i++) if (['ee', 'eu', 'oo'].includes(g[i]) && g[i + 1] === 'r') return false;
  return !['b', 'd'].includes(g[g.length - 1]);
}

/** Alle klanken van het woord zitten in de set. */
export function usesOnly(word: Word, letters: ReadonlySet<string>): boolean {
  return word.graphemes.every((g) => letters.has(g));
}
