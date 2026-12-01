import { describe, expect, it } from 'vitest';
import { LEXICON } from '../src/lang/lexicon';
import { ADVANCE, FORM2, glyphTransform, X_HEIGHT } from '../src/presentation/letters';
import { PICTURE_IDS } from '../src/presentation/pictures';

/** Pas een SVG-transform ("translate(a b) scale(c d)") toe op een punt. */
function apply(transform: string, [x, y]: [number, number]): [number, number] {
  const ops = [...transform.matchAll(/(translate|scale)\(([^)]*)\)/g)].map((m) => [m[1], m[2].trim().split(/[\s,]+/).map(Number)] as const);
  // SVG past de laatste bewerking eerst toe.
  for (const [op, [a, b = op === 'scale' ? a : 0]] of [...ops].reverse()) {
    if (op === 'scale') [x, y] = [x * a, y * b];
    else [x, y] = [x + a, y + b];
  }
  return [x, y];
}

describe('SVG-letters b, d, p', () => {
  const points: [number, number][] = [[130, 1600], [1060, 540], [575, -25], [330, 585]];

  it('d is het exacte spiegelbeeld (links-rechts) van b binnen dezelfde breedte', () => {
    for (const p of points) {
      const [bx, by] = apply(glyphTransform('b'), p);
      const [dx, dy] = apply(glyphTransform('d'), p);
      expect(dx).toBeCloseTo(ADVANCE - bx);
      expect(dy).toBeCloseTo(by);
    }
  });

  it('p is de b op zijn kop: de buik blijft op de x-hoogte, de stok gaat onder de basislijn', () => {
    for (const p of points) {
      const [bx, by] = apply(glyphTransform('b'), p);
      const [px, py] = apply(glyphTransform('p'), p);
      expect(px).toBeCloseTo(bx);
      expect(py).toBeCloseTo(-X_HEIGHT - by); // spiegel om y = −x-hoogte/2
    }
    const [, stemTop] = apply(glyphTransform('p'), [130, 1600]);
    expect(stemTop).toBeGreaterThan(0); // onder de basislijn (SVG-y omlaag)
  });
});

describe('plaatjes', () => {
  it('elk plaatje uit de woordenlijst bestaat', () => {
    for (const w of LEXICON) if (w.picture) expect(PICTURE_IDS, w.word).toContain(w.picture);
  });
});

describe('tweede lettervorm (stok en bal)', () => {
  it('past met lijndikte en al binnen dezelfde breedte en hoogte (ook als d en p)', () => {
    const half = FORM2.stroke / 2;
    expect(FORM2.stickX - half).toBeGreaterThanOrEqual(0);
    expect(FORM2.bowlX + FORM2.bowlR + half).toBeLessThanOrEqual(ADVANCE);
    expect(FORM2.bowlX - FORM2.bowlR).toBe(FORM2.stickX); // bolletje raakt de stok
    expect(FORM2.bowlY + FORM2.bowlR).toBeLessThanOrEqual(X_HEIGHT); // bolletje binnen de x-hoogte
    expect(FORM2.bowlY - FORM2.bowlR - half).toBeGreaterThanOrEqual(0); // niet onder de basislijn
    // p: de stok gaat onder de basislijn tot (stickTop − x-hoogte); met lijndikte binnen −600.
    expect(FORM2.stickTop - X_HEIGHT + half).toBeLessThanOrEqual(600);
    expect(FORM2.stickTop + half).toBeLessThanOrEqual(1700);
  });
});
