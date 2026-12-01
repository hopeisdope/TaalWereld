import { describe, expect, it } from 'vitest';
import { advance, LOOKAHEAD, lift, nearStart, strokesFor, STROKE_GEOMETRY, TRACE_START, type Point } from '../src/lang/strokes';
import { FORM2 } from '../src/presentation/letters';

/** Teken-oppervlak met teken (positief = met de klok mee op het scherm, y omlaag). */
function signedArea(pts: Point[]): number {
  let a = 0;
  for (let i = 0; i + 1 < pts.length; i++) a += pts[i].x * pts[i + 1].y - pts[i + 1].x * pts[i].y;
  return a / 2;
}

describe('schrijfvolgorde', () => {
  it('maten gelijk aan de tweede lettervorm (stok en bal)', () => {
    expect(STROKE_GEOMETRY.stickX).toBe(FORM2.stickX);
    expect(STROKE_GEOMETRY.bowlX).toBe(FORM2.bowlX);
    expect(STROKE_GEOMETRY.bowlR).toBe(FORM2.bowlR);
    expect(-STROKE_GEOMETRY.stickTop).toBe(FORM2.stickTop);
    expect(-STROKE_GEOMETRY.bowlY).toBe(FORM2.bowlY);
  });

  it('b: eerst de stok van boven naar beneden, dan de buik met de klok mee, vanaf de stok', () => {
    const [stick, bowl] = strokesFor('b');
    expect(stick[0].y).toBeLessThan(stick[stick.length - 1].y); // omlaag
    expect(stick[0].x).toBe(STROKE_GEOMETRY.stickX);
    expect(bowl[0].x).toBeCloseTo(STROKE_GEOMETRY.stickX); // begint bij de stok
    expect(signedArea(bowl)).toBeGreaterThan(0); // met de klok mee
    expect(bowl[1].y).toBeLessThan(bowl[0].y); // eerst omhoog
  });

  it('d: eerst de buik tegen de klok in vanaf "2 uur", dan de stok van boven naar beneden rechts', () => {
    const [bowl, stick] = strokesFor('d');
    const cx = STROKE_GEOMETRY.advance - STROKE_GEOMETRY.bowlX;
    expect(bowl[0].x).toBeGreaterThan(cx); // rechts
    expect(bowl[0].y).toBeLessThan(STROKE_GEOMETRY.bowlY); // boven het midden
    expect(signedArea(bowl)).toBeLessThan(0); // tegen de klok in
    expect(stick[0].y).toBeLessThan(stick[stick.length - 1].y);
    expect(stick[0].x).toBe(STROKE_GEOMETRY.advance - STROKE_GEOMETRY.stickX);
  });

  it('b en d zijn elkaars spiegelbeeld (dezelfde punten, gespiegeld)', () => {
    const bPts = strokesFor('b').flat().map((p) => `${Math.round(STROKE_GEOMETRY.advance - p.x)},${Math.round(p.y)}`);
    const dPts = new Set(strokesFor('d').flat().map((p) => `${Math.round(p.x)},${Math.round(p.y)}`));
    const missing = bPts.filter((k) => !dPts.has(k));
    // De cirkels beginnen op een ander punt; de punten liggen op dezelfde cirkel, dus bijna allemaal gelijk.
    expect(missing.length).toBeLessThan(bPts.length * 0.6);
  });
});

describe('voortgang bij overtrekken', () => {
  const strokes = strokesFor('b');
  const tol = 120;

  it('langs de lijnen vegen → klaar', () => {
    let p = TRACE_START;
    for (const s of strokes) for (const pt of s) p = advance(strokes, p, pt, tol);
    expect(p.done).toBe(true);
  });

  it('verkeerd om (van onder naar boven) telt niet, maar is ook geen fout', () => {
    const reversed = [...strokes[0]].reverse();
    // Het scherm begint pas te volgen als de vinger bij het startpunt neerkomt.
    expect(nearStart(strokes, TRACE_START, reversed[0], tol)).toBe(false);
    // En zelfs als er gevolgd zou worden: de lijn raakt nooit af.
    let p = TRACE_START;
    for (const pt of reversed) p = advance(strokes, p, pt, tol);
    expect(p.stroke).toBe(0);
    expect(p.point).toBeLessThan(strokes[0].length / 2);
  });

  it('ver naast de lijn telt niet', () => {
    let p = TRACE_START;
    for (const pt of strokes[0]) p = advance(strokes, p, { x: pt.x + 500, y: pt.y }, tol);
    expect(p.point).toBe(0);
  });

  it('eerst de buik bij de b telt niet: de volgorde is stok → buik', () => {
    let p = TRACE_START;
    for (const pt of strokes[1]) p = advance(strokes, p, pt, tol);
    expect(p.stroke).toBe(0);
    expect(p.done).toBe(false);
  });

  it('loslaten halverwege: die lijn opnieuw, eerdere lijnen blijven', () => {
    let p = TRACE_START;
    for (const pt of strokes[0]) p = advance(strokes, p, pt, tol);
    for (const pt of strokes[1].slice(0, 20)) p = advance(strokes, p, pt, tol);
    expect(p.stroke).toBe(1);
    p = lift(p);
    expect(p).toEqual({ stroke: 1, point: 0, done: false });
  });

  it('beginnen kan alleen bij het startpunt van de huidige lijn', () => {
    expect(nearStart(strokes, TRACE_START, strokes[0][0], tol)).toBe(true);
    expect(nearStart(strokes, TRACE_START, strokes[0][strokes[0].length - 1], tol)).toBe(false);
  });

  it(`een sprong van meer dan ${LOOKAHEAD} punten vooruit telt niet (geen afsnijden)`, () => {
    const far = strokes[0][LOOKAHEAD + 2];
    expect(advance(strokes, TRACE_START, far, 10).point).toBe(0);
    const near = strokes[0][LOOKAHEAD];
    expect(advance(strokes, TRACE_START, near, 10).point).toBe(LOOKAHEAD);
  });
});
