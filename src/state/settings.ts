/**
 * Instellingen en voortgang (pure functies; opslag via src/storage).
 */
import { DEFAULT_CURRICULUM, parseCurriculum, type CurriculumChoice } from '../lang/curriculum';
import { answerKey, answerSide, TAIL, type BdTask, type Side } from '../lang/generate';
import { INITIAL_BD, parseBd, type BdState } from './bd';

export interface Settings {
  sound: boolean;
  /** Lijn 3-editie en thema (of de veilige standaard). */
  curriculum: CurriculumChoice;
  /** Heeft de ouder editie/thema al bewust gekozen? */
  curriculumChosen: boolean;
  /** Twijfelachtige plaatjes die de ouder heeft goedgekeurd (woorden). */
  approvedPictures: string[];
  /** Voorbeelden die het kind al heeft gezien (soort opdracht). */
  seenDemos: string[];
  /** Dagelijks rondje: de eerste ▶ van de dag gaat meteen naar het bed (plan §3.6). */
  dailyRound: boolean;
  /** Dag (JJJJ-MM-DD) waarop het dagelijkse rondje voor het laatst is afgemaakt. */
  lastDaily?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  curriculum: DEFAULT_CURRICULUM,
  curriculumChosen: false,
  approvedPictures: [],
  seenDemos: [],
  dailyRound: true,
};

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function parseSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  const d = raw as Record<string, unknown>;
  return {
    sound: d.sound !== false,
    curriculum: parseCurriculum(d.curriculum),
    curriculumChosen: d.curriculumChosen === true,
    approvedPictures: strings(d.approvedPictures),
    seenDemos: strings(d.seenDemos),
    dailyRound: d.dailyRound !== false,
    ...(typeof d.lastDaily === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.lastDaily) ? { lastDaily: d.lastDaily } : {}),
  };
}

/** Is het dagelijkse rondje vandaag nog niet gedaan? */
export function dailyDue(settings: Settings, today: string): boolean {
  return settings.dailyRound && settings.lastDaily !== today;
}

export interface Progress {
  bd: BdState;
  /** Verdiende bouwstenen (één per ronde) voor het huis van de bever. */
  bricks: number;
  /** Staart van de laatste antwoorden, zodat een nieuwe ronde niet herhaalt. */
  lastKeys: string[];
  lastSides: Side[];
  lastWords: string[];
}

/** Zoveel vorige woorden onthouden om een woord niet direct te herhalen. */
export const WORD_TAIL = 2;

export const INITIAL_PROGRESS: Progress = { bd: INITIAL_BD, bricks: 0, lastKeys: [], lastSides: [], lastWords: [] };

export function parseProgress(raw: unknown): Progress {
  if (!raw || typeof raw !== 'object') return INITIAL_PROGRESS;
  const d = raw as Record<string, unknown>;
  const bricks = typeof d.bricks === 'number' && Number.isInteger(d.bricks) && d.bricks >= 0 ? d.bricks : 0;
  return {
    bd: parseBd(d.bd),
    bricks,
    lastKeys: strings(d.lastKeys).slice(-TAIL),
    lastSides: strings(d.lastSides).filter((s): s is Side => s === 'left' || s === 'right').slice(-TAIL),
    lastWords: strings(d.lastWords).slice(-WORD_TAIL),
  };
}

/**
 * Onthoud het antwoord van een opgeloste opdracht (ook voordoen en zelf proberen), zodat de
 * volgende opdracht en de volgende ronde de volgorde-regels over de grens heen houden.
 */
export function rememberAnswer(progress: Progress, task: BdTask): Progress {
  const side = answerSide(task);
  return {
    ...progress,
    lastKeys: [...progress.lastKeys, answerKey(task)].slice(-TAIL),
    lastSides: side ? [...progress.lastSides, side].slice(-TAIL) : progress.lastSides,
    lastWords: task.kind === 'hear' || task.kind === 'read' ? [...progress.lastWords, task.word].slice(-WORD_TAIL) : progress.lastWords,
  };
}

/** Sterren voor een ronde: altijd minstens één. */
export function starsFor(mistakes: number): 1 | 2 | 3 {
  if (mistakes <= 1) return 3;
  if (mistakes <= 3) return 2;
  return 1;
}
