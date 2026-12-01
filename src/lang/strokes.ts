/**
 * Overtrekken (plan §3.4): de schrijfvolgorde van b en d als punten, en hoe ver het kind langs
 * een lijn is gekomen. Puur: geen DOM.
 *
 * Coördinaten zoals in de SVG van de tweede lettervorm (`presentation/letters.ts` FORM2), in
 * font-eenheden maar met y omlaag (SVG): basislijn y = 0, x-hoogte y = −1040, stok tot y = −1515.
 *
 * - b: stok van boven naar beneden; dan vanaf de stok omhoog en met de klok mee rond naar rechts.
 * - d: rondje beginnen bij "2 uur", tegen de klok in rond; dan de stok van boven naar beneden.
 * Lees- en schrijfrichting vallen samen: b = eerst de stok, d = eerst de buik.
 */

export interface Point {
  x: number;
  y: number;
}

/** Zelfde maten als FORM2 (stok en bal). */
export const STROKE_GEOMETRY = { advance: 1155, stickX: 240, stickTop: -1515, stickBottom: -60, bowlX: 650, bowlY: -500, bowlR: 410 } as const;

const STEPS_STICK = 24;
const STEPS_BOWL = 48;

function line(from: Point, to: Point, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => ({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }));
}

/**
 * Cirkel vanaf hoek `start` (graden, 0 = rechts, 90 = onder in SVG-coördinaten), `sweep` graden
 * verder. Positieve sweep = met de klok mee op het scherm.
 */
function arc(cx: number, cy: number, r: number, start: number, sweep: number, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((start + (sweep * i) / steps) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
}

export type TraceLetter = 'b' | 'd';

/** De lijnen van een letter in schrijfvolgorde. */
export function strokesFor(letter: TraceLetter): Point[][] {
  const g = STROKE_GEOMETRY;
  if (letter === 'b') {
    return [
      line({ x: g.stickX, y: g.stickTop }, { x: g.stickX, y: g.stickBottom }, STEPS_STICK),
      // Vanaf de stok (links, "9 uur") met de klok mee: omhoog, rechts, onder, terug.
      arc(g.bowlX, g.bowlY, g.bowlR, 180, 360, STEPS_BOWL),
    ];
  }
  const cx = g.advance - g.bowlX;
  const stickX = g.advance - g.stickX;
  return [
    // "2 uur" = 60° boven rechts (−30° in SVG-hoeken); tegen de klok in, een hele ronde.
    arc(cx, g.bowlY, g.bowlR, -30, -360, STEPS_BOWL),
    line({ x: stickX, y: g.stickTop }, { x: stickX, y: g.stickBottom }, STEPS_STICK),
  ];
}

/** Voortgang: welke lijn, en hoeveel punten van die lijn al gehaald. */
export interface TraceProgress {
  stroke: number;
  point: number;
  done: boolean;
}

export const TRACE_START: TraceProgress = { stroke: 0, point: 0, done: false };

/** Hoeveel punten vooruit een vinger mag "springen" (snelle vegen); achteruit telt nooit. */
export const LOOKAHEAD = 4;

/**
 * Verwerk één vingerpositie. Alleen vooruit langs de lijn telt, en alleen dicht bij de lijn
 * (`tolerance` in dezelfde eenheden). Verkeerd om of ernaast doet niets (geen fout).
 */
export function advance(strokes: readonly Point[][], p: TraceProgress, finger: Point, tolerance: number): TraceProgress {
  if (p.done) return p;
  const pts = strokes[p.stroke];
  let point = p.point;
  for (let k = point + 1; k <= Math.min(pts.length - 1, point + LOOKAHEAD); k++) {
    if (Math.hypot(pts[k].x - finger.x, pts[k].y - finger.y) <= tolerance) point = k;
  }
  if (point < pts.length - 1) return { ...p, point };
  const stroke = p.stroke + 1;
  return stroke >= strokes.length ? { stroke: p.stroke, point, done: true } : { stroke, point: 0, done: false };
}

/** Mag de vinger hier beginnen? Alleen bij het startpunt van de huidige lijn. */
export function nearStart(strokes: readonly Point[][], p: TraceProgress, finger: Point, tolerance: number): boolean {
  const s = strokes[p.stroke][0];
  return Math.hypot(s.x - finger.x, s.y - finger.y) <= tolerance * 1.5;
}

/** Vinger losgelaten midden in een lijn: die lijn opnieuw (eerdere lijnen blijven staan). */
export function lift(p: TraceProgress): TraceProgress {
  return p.done ? p : { ...p, point: 0 };
}
