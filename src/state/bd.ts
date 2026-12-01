/**
 * Voortgang en adaptiviteit in de b/d-hoek. Puur en deterministisch (plan §3.5).
 *
 * - Alleen de eerste poging per opdracht telt (na een fout ziet het kind het antwoord al).
 * - Naar de volgende stap: ≥ 8 van de laatste 10 goed, minstens 10 opdrachten in de stap.
 * - Stap 2 (alleen b) op zijn vroegst de kalenderdag ná het halen van stap 1.
 * - Stap terug: < 5 van de laatste 10 goed.
 * - Stap 4–5: na 2 b/d-fouten op rij staat het anker 3 opdrachten lang vast in beeld.
 * - De ouder kan een stap vastzetten; dat gaat voor.
 * Nooit een stap op basis van één antwoord.
 */
import type { PlayableStep, Step } from '../lang/generate';

export const ADAPTIVE_RULES = {
  window: 10,
  promoteAt: 8,
  minInStep: 10,
  demoteBelow: 5,
  anchorAfterErrors: 2,
  anchorHoldTasks: 3,
  reportWindow: 20,
  /** Zoveel opdrachten per ronde in het bed. */
  roundSize: 6,
} as const;

export interface BdState {
  /** Stap waar het kind in zit (1–5). */
  step: Step;
  /** Eerste pogingen in de huidige stap (laatste `window`), true = goed. */
  recent: boolean[];
  /** Aantal opdrachten in de huidige stap. */
  inStep: number;
  /** Nog zoveel opdrachten met het anker vast in beeld (stap 4–5). */
  anchorHold: number;
  /** b/d-fouten op rij (eerste pogingen). */
  errorsInRow: number;
  /** Stap 2 mag pas vanaf deze datum (JJJJ-MM-DD). */
  step2From?: string;
  /** Laatste `reportWindow` eerste pogingen over alle stappen (voor de ouder). */
  report: boolean[];
  /** Door de ouder vastgezette stap. */
  locked?: Step;
}

export const INITIAL_BD: BdState = { step: 1, recent: [], inStep: 0, anchorHold: 0, errorsInRow: 0, report: [] };

/** JJJJ-MM-DD van de dag na `today`. Puur (rekent in UTC op de datumstring). */
export function nextDay(today: string): string {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Welke stap wordt nu gespeeld? Rekening houdend met de ouder, het thema (`maxStep`) en de
 * regel dat stap 2 pas de volgende kalenderdag begint. 0 = (nog) niets te spelen.
 */
export function effectiveStep(state: BdState, maxStep: PlayableStep, today: string): PlayableStep {
  if (maxStep === 0) return 0;
  let step: Step = state.locked ?? state.step;
  if (step > maxStep) step = maxStep;
  if (!state.locked && step === 2 && state.step2From && today < state.step2From) step = 1;
  return step;
}

export type AnchorMode = 'fixed' | 'button';

/** Stap 1–3: het bed staat altijd in beeld. Stap 4–5: via de 🛏️-knop, tenzij het tijdelijk vast staat. */
export function anchorMode(state: BdState, playedStep: Step): AnchorMode {
  if (playedStep <= 3) return 'fixed';
  return state.anchorHold > 0 ? 'fixed' : 'button';
}

const lastN = (list: readonly boolean[], n: number) => list.slice(-n);
const correctCount = (list: readonly boolean[]) => list.filter(Boolean).length;

/**
 * Verwerk de eerste poging van één opdracht. `playedStep` is de stap die echt gespeeld werd;
 * telt alleen mee voor op/af als die gelijk is aan de stap van het kind (niet bij een
 * tijdelijke terugval door de datum of het thema).
 */
export function recordFirstAttempt(state: BdState, correct: boolean, playedStep: Step, today: string): BdState {
  const report = lastN([...state.report, correct], ADAPTIVE_RULES.reportWindow);
  const errorsInRow = correct ? 0 : state.errorsInRow + 1;
  let anchorHold = Math.max(0, state.anchorHold - 1);
  if (playedStep >= 4 && errorsInRow >= ADAPTIVE_RULES.anchorAfterErrors) anchorHold = ADAPTIVE_RULES.anchorHoldTasks;

  const base: BdState = { ...state, report, errorsInRow, anchorHold };
  if (playedStep !== state.step || state.locked) return base;

  const recent = lastN([...state.recent, correct], ADAPTIVE_RULES.window);
  const inStep = state.inStep + 1;
  const full = recent.length >= ADAPTIVE_RULES.window && inStep >= ADAPTIVE_RULES.minInStep;

  if (full && correctCount(recent) >= ADAPTIVE_RULES.promoteAt && state.step < 5) {
    const step = (state.step + 1) as Step;
    return { ...base, step, recent: [], inStep: 0, anchorHold: 0, errorsInRow: 0, step2From: step === 2 ? nextDay(today) : state.step2From };
  }
  if (full && correctCount(recent) < ADAPTIVE_RULES.demoteBelow && state.step > 1) {
    return { ...base, step: (state.step - 1) as Step, recent: [], inStep: 0, anchorHold: 0, errorsInRow: 0 };
  }
  return { ...base, recent, inStep };
}

/** Voor de ouder: % goed van de laatste 20 eerste pogingen (null = nog te weinig). */
export function reportPercent(state: BdState): number | null {
  if (state.report.length < 5) return null;
  return Math.round((correctCount(state.report) / state.report.length) * 100);
}

/** Zet kapotte of oude opgeslagen data om naar een geldige toestand. */
export function parseBd(raw: unknown): BdState {
  if (!raw || typeof raw !== 'object') return INITIAL_BD;
  const d = raw as Record<string, unknown>;
  const isStep = (v: unknown): v is Step => v === 1 || v === 2 || v === 3 || v === 4 || v === 5;
  const bools = (v: unknown, max: number) => (Array.isArray(v) ? v.filter((x): x is boolean => typeof x === 'boolean').slice(-max) : []);
  const nat = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);
  return {
    step: isStep(d.step) ? d.step : 1,
    recent: bools(d.recent, ADAPTIVE_RULES.window),
    inStep: nat(d.inStep),
    anchorHold: Math.min(nat(d.anchorHold), ADAPTIVE_RULES.anchorHoldTasks),
    errorsInRow: nat(d.errorsInRow),
    report: bools(d.report, ADAPTIVE_RULES.reportWindow),
    ...(typeof d.step2From === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.step2From) ? { step2From: d.step2From } : {}),
    ...(isStep(d.locked) ? { locked: d.locked } : {}),
  };
}

/** Lokale datum als JJJJ-MM-DD (de dag van het kind, niet UTC). */
export function localDay(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
