/**
 * Opdrachten voor de b/d-hoek (het bed). Puur en deterministisch bij een gegeven rng.
 * Didactiek en regels: IMPLEMENTATION_PLAN.md §3.
 *
 * Stap 1: alleen d zoeken · stap 2: alleen b zoeken · stap 3: b/d sorteren naar het bed ·
 * stap 4: hoor het woord, kies b of d · stap 5: plaatje → kies het woord (doos | boos).
 */
import type { Known, Structure } from './curriculum';
import { structureOf } from './graphemes';
import { isPure, LEXICON, mirrorWord, usesOnly, type Word } from './lexicon';

export type Rng = () => number;
export type BD = 'b' | 'd';
export type Side = 'left' | 'right';
export type Step = 1 | 2 | 3 | 4 | 5;
/** 0 = met de ingestelde letters valt er (nog) niets te spelen in het bed. */
export type PlayableStep = 0 | Step;

export type BdTask =
  /** Tik alle `target`-letters. `answer` = posities (oplopend). */
  | { kind: 'hunt'; target: BD; tiles: readonly string[]; answer: readonly number[] }
  /** Sleep elke tegel naar zijn kant van het bed (b = hoofdeinde, d = voeteneinde). */
  | { kind: 'sort'; tiles: readonly BD[] }
  /** Hoor `word` en kies de eerste letter. `choices` = links, rechts. */
  | { kind: 'hear'; word: string; answer: BD; choices: readonly [BD, BD] }
  /** Overtrek de letter met de vinger (plan §3.4). Telt nooit mee voor de stap. */
  | { kind: 'trace'; letter: BD }
  /**
   * Zie het plaatje van `word` en kies het woord. `choices` = links, rechts.
   * `form`: 1 = de gewone leesletter, 2 = de tweede lettervorm (plan §3.3, Malmberg-tip).
   */
  | { kind: 'read'; word: string; answer: string; choices: readonly [string, string]; form: LetterForm };

export type LetterForm = 1 | 2;

export const STEP_KIND = { 1: 'hunt', 2: 'hunt', 3: 'sort', 4: 'hear', 5: 'read' } as const;

/** Regels voor de volgorde van antwoorden (plan §3.3). */
export const ORDER_RULES = {
  /** Hoogstens zoveel keer hetzelfde antwoord op rij. */
  maxSame: 3,
  /** Hoogstens zoveel wissels op rij (b,d,b,d = 3 wissels). */
  maxSwitches: 3,
  huntTiles: 8,
  huntTargets: [2, 4] as const,
  sortTiles: 4,
  /** In stap 5 staat elke zoveelste opdracht in de tweede lettervorm. */
  secondFormEvery: 3,
  /** Minimaal aantal verschillende afleiders bij het zoeken (uit de bekende letters). */
  minDistractors: 2,
  /** Minimaal aantal woorden per letter voor stap 4 en 5 (anders raadt het kind op het plaatje). */
  minWordsPerLetter: 2,
} as const;

/** Letters die niet op b, d of p lijken: veilige afleiders bij het zoeken. */
const SHAPE_CONFUSABLE = new Set(['b', 'd', 'p', 'q', 'g', 'a', 'o', 'l', 'h']);

/** Afleiders bij het zoeken: alleen bekende losse letters die niet op b/d/p lijken. */
export function huntDistractors(known: Known): string[] {
  return [...known.read].filter((g) => g.length === 1 && !SHAPE_CONFUSABLE.has(g)).sort();
}

function pick<T>(list: readonly T[], rng: Rng): T {
  return list[Math.floor(rng() * list.length) % list.length];
}

function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Zoveel vorige antwoorden zijn nodig om een te lange run of wisselreeks te herkennen. */
export const TAIL = Math.max(ORDER_RULES.maxSame, ORDER_RULES.maxSwitches + 1);

/** Voldoet de reeks aan de volgorde-regels (hoogstens 3 gelijk, hoogstens 3 wissels op rij)? */
export function orderOk<T>(seq: readonly T[]): boolean {
  let same = 1;
  let switches = 0;
  for (let i = 1; i < seq.length; i++) {
    if (seq[i] === seq[i - 1]) {
      same++;
      switches = 0;
    } else {
      same = 1;
      switches++;
    }
    if (same > ORDER_RULES.maxSame || switches > ORDER_RULES.maxSwitches) return false;
  }
  return true;
}

/**
 * Een gebalanceerde reeks van twee waarden (verschil in aantal hoogstens 1) die samen met
 * de staart van de vorige reeks aan de volgorde-regels voldoet.
 */
export function binarySequence<T>(n: number, values: readonly [T, T], rng: Rng, tail: readonly T[] = []): T[] {
  for (let attempt = 0; attempt < 500; attempt++) {
    const half = Math.floor(n / 2);
    const extra = n % 2 ? (rng() < 0.5 ? values[0] : values[1]) : null;
    const base: T[] = [...Array(half).fill(values[0]), ...Array(half).fill(values[1]), ...(extra === null ? [] : [extra])];
    const seq = shuffle(base, rng);
    // Alleen het laatste stuk van de staart telt (genoeg om een run of wisselreeks te zien),
    // zodat een oude, al afgesloten staart nooit alles blokkeert.
    if (orderOk([...tail.slice(-TAIL), ...seq])) return seq;
  }
  // Vangnet (komt in de praktijk niet voor): blokjes van twee, beginnend tegen de staart in.
  const start = tail.length && tail[tail.length - 1] === values[0] ? 1 : 0;
  return Array.from({ length: n }, (_, i) => values[(start + Math.floor(i / 2)) % 2]);
}

const startsWithBD = (w: Word): w is Word & { graphemes: readonly [BD, ...string[]] } => w.graphemes[0] === 'b' || w.graphemes[0] === 'd';
const endsWithBD = (w: Word) => ['b', 'd'].includes(w.graphemes[w.graphemes.length - 1]);

const structureIn = (w: Word, set: ReadonlySet<Structure>) => set.has(structureOf(w.graphemes) as Structure);
/** Alleen het eind-b/-d-probleem (geen -eer/-eur/-oor): mag vanaf het thema waarin het komt. */
const pureExceptFinalBD = (w: Word) => isPure({ ...w, graphemes: [...w.graphemes, 'k'] });

/**
 * Woorden voor stap 4 (luisteren/spellen): klankzuiver, b/d altijd vooraan en nooit achteraan,
 * met plaatje, alleen spellingletters en -structuren.
 */
export function hearPool(known: Known): Record<BD, Word[]> {
  const ok = LEXICON.filter((w) => w.picture && startsWithBD(w) && !endsWithBD(w) && isPure(w) && usesOnly(w, known.spell) && structureIn(w, known.spellStructures));
  return { b: ok.filter((w) => w.graphemes[0] === 'b'), d: ok.filter((w) => w.graphemes[0] === 'd') };
}

/**
 * Doelwoorden voor stap 5 (lezen): met plaatje zonder twijfel (of door de ouder goedgekeurd),
 * b/d vooraan, en het spiegelwoord bestaat en valt ook binnen de leesset.
 */
export function readPool(known: Known, approvedPictures: readonly string[] = []): Record<BD, Word[]> {
  const ok = LEXICON.filter((w) => {
    if (!w.picture || !startsWithBD(w)) return false;
    if (w.pictureDoubt && !approvedPictures.includes(w.word)) return false;
    const mirror = mirrorWord(w);
    if (!mirror) return false;
    for (const x of [w, mirror]) {
      if (!pureExceptFinalBD(x)) return false;
      if (endsWithBD(x) && !known.finalBDInReading) return false;
      if (!usesOnly(x, known.read) || !structureIn(x, known.readStructures)) return false;
    }
    return true;
  });
  return { b: ok.filter((w) => w.graphemes[0] === 'b'), d: ok.filter((w) => w.graphemes[0] === 'd') };
}

/**
 * Hoogste stap die met de ingestelde letters te spelen is (plan §3.3): niets zolang de d nog
 * niet gelezen wordt; stap 2+ pas als de b in het thema zit; stap 4/5 alleen met minstens twee
 * woorden voor zowel b als d (anders kiest het kind op het plaatje).
 */
export function maxPlayableStep(known: Known, approvedPictures: readonly string[] = []): PlayableStep {
  if (!known.read.has('d') || huntDistractors(known).length < ORDER_RULES.minDistractors) return 0;
  if (!known.read.has('b')) return 1;
  const enough = (pool: Record<BD, Word[]>) => pool.b.length >= ORDER_RULES.minWordsPerLetter && pool.d.length >= ORDER_RULES.minWordsPerLetter;
  if (!enough(hearPool(known))) return 3;
  if (!enough(readPool(known, approvedPictures))) return 4;
  return 5;
}

/** Sleutel van het antwoord van een opdracht, om herhaling over de grens heen te voorkomen. */
export function answerKey(task: BdTask): string {
  switch (task.kind) {
    case 'hunt':
      return task.answer.join(',');
    case 'sort':
      return `b${task.tiles.filter((t) => t === 'b').length}`;
    case 'hear':
      return task.answer;
    case 'read':
      return task.answer.startsWith('b') ? 'b' : 'd';
    case 'trace':
      return `trace-${task.letter}`;
  }
}

/** Telt deze opdracht mee voor de stap? Overtrekken nooit (het keurt ook nooit af). */
export function counts(task: BdTask): boolean {
  return task.kind !== 'trace';
}

/** Plek van het goede antwoord bij twee keuzes. */
export function answerSide(task: BdTask): Side | null {
  if (task.kind === 'hear') return task.choices[0] === task.answer ? 'left' : 'right';
  if (task.kind === 'read') return task.choices[0] === task.answer ? 'left' : 'right';
  return null;
}

export interface RoundInput {
  known: Known;
  rng: Rng;
  /** Antwoordsleutels van de laatste opdrachten (oudste eerst), ook uit vorige rondes. */
  previousKeys?: readonly string[];
  /** Plekken van het goede antwoord bij de laatste opdrachten met twee keuzes. */
  previousSides?: readonly Side[];
  /** Woorden van de laatste opdrachten (niet direct herhalen). */
  previousWords?: readonly string[];
  approvedPictures?: readonly string[];
  /** Zoveel opdrachten vooraf tellen niet mee (voordoen + zelf proberen). */
  leadIn?: number;
  /** Stap 1–2: sluit af met één keer overtrekken van de letter. */
  withTrace?: boolean;
}

/** Een ronde van `count` opdrachten voor `step`. Het eerste kan als voorbeeld dienen. */
export function buildRound(step: Step, count: number, input: RoundInput): BdTask[] {
  switch (STEP_KIND[step]) {
    case 'hunt': {
      const target: BD = step === 1 ? 'd' : 'b';
      const round = huntRound(target, count, input);
      return input.withTrace ? [...round, { kind: 'trace', letter: target }] : round;
    }
    case 'sort':
      return sortRound(count, input);
    case 'hear':
      return hearRound(count, input);
    case 'read':
      return readRound(count, input);
  }
}

function huntRound(target: BD, count: number, { known, rng, previousKeys = [] }: RoundInput): BdTask[] {
  const distractors = huntDistractors(known);
  if (!distractors.length) throw new Error('Geen bekende letters om tussen te zoeken');
  const tasks: BdTask[] = [];
  let lastKey = previousKeys[previousKeys.length - 1];
  for (let i = 0; i < count; i++) {
    let task: BdTask;
    do {
      const [lo, hi] = ORDER_RULES.huntTargets;
      const n = lo + Math.floor(rng() * (hi - lo + 1));
      const positions = shuffle([...Array(ORDER_RULES.huntTiles).keys()], rng).slice(0, n).sort((a, b) => a - b);
      const tiles = Array.from({ length: ORDER_RULES.huntTiles }, (_, p) => (positions.includes(p) ? target : pick(distractors, rng)));
      task = { kind: 'hunt', target, tiles, answer: positions };
    } while (answerKey(task) === lastKey);
    lastKey = answerKey(task);
    tasks.push(task);
  }
  return tasks;
}

function sortRound(count: number, { rng, previousKeys = [] }: RoundInput): BdTask[] {
  const tasks: BdTask[] = [];
  let lastKey = previousKeys[previousKeys.length - 1];
  for (let i = 0; i < count; i++) {
    let task: BdTask;
    do {
      // Nooit alle tegels dezelfde letter; de verhouding wisselt.
      const bCount = 1 + Math.floor(rng() * (ORDER_RULES.sortTiles - 1));
      const tiles: BD[] = [...Array(bCount).fill('b'), ...Array(ORDER_RULES.sortTiles - bCount).fill('d')];
      task = { kind: 'sort', tiles: shuffle(tiles, rng) };
    } while (answerKey(task) === lastKey);
    lastKey = answerKey(task);
    tasks.push(task);
  }
  return tasks;
}

function choiceRound(
  count: number,
  input: RoundInput,
  pool: Record<BD, Word[]>,
  make: (word: Word, side: Side) => BdTask,
): BdTask[] {
  const { rng, previousKeys = [], previousSides = [], previousWords = [] } = input;
  if (pool.b.length === 0 || pool.d.length === 0) throw new Error('Te weinig woorden voor deze stap');
  const letterTail = previousKeys.filter((k): k is BD => k === 'b' || k === 'd');
  const letters = binarySequence<BD>(count, ['b', 'd'], rng, letterTail);
  const sides = binarySequence<Side>(count, ['left', 'right'], rng, previousSides);
  const recent = [...previousWords];
  return letters.map((letter, i) => {
    const options = pool[letter];
    const fresh = options.filter((w) => !recent.slice(-2).includes(w.word));
    const word = pick(fresh.length ? fresh : options, rng);
    recent.push(word.word);
    return make(word, sides[i]);
  });
}

function hearRound(count: number, input: RoundInput): BdTask[] {
  const pool = hearPool(input.known);
  return choiceRound(count, input, pool, (word, side) => {
    const answer = word.graphemes[0] as BD;
    const other: BD = answer === 'b' ? 'd' : 'b';
    return { kind: 'hear', word: word.word, answer, choices: side === 'left' ? [answer, other] : [other, answer] };
  });
}

function readRound(count: number, input: RoundInput): BdTask[] {
  const pool = readPool(input.known, input.approvedPictures);
  const every = ORDER_RULES.secondFormEvery;
  let i = -(input.leadIn ?? 0);
  return choiceRound(count, input, pool, (word, side) => {
    const mirror = mirrorWord(word)!.word;
    // Af en toe de tweede lettervorm, zodat het kind de vorm herkent en niet één plaatje onthoudt.
    // Geteld vanaf de eerste opdracht die meetelt: voordoen en zelf proberen gewoon, en ook de
    // eerste echte opdracht nooit in de tweede vorm.
    const n = i++;
    const form: LetterForm = n >= 0 && n % every === every - 1 ? 2 : 1;
    return { kind: 'read', word: word.word, answer: word.word, choices: side === 'left' ? [word.word, mirror] : [mirror, word.word], form };
  });
}
