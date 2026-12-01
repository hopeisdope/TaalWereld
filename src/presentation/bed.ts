/**
 * Het ankerbeeld (plan §3.1): het woord "bed" ziet eruit als een bed. De b is het hoofdeinde
 * (stok links, bolletje rechts), de d het voeteneinde (bolletje links, stok rechts). De bever
 * slaapt ertussen. Het woord zelf is alleen een beeld; het wordt nooit uitgesproken of gehakt.
 *
 * De twee helften zijn ook de sleepdoelen bij het sorteren (stap 3).
 */
import { B_PATH, E_PATH, glyphTransform } from './letters';

const SVG_NS = 'http://www.w3.org/2000/svg';
const B_X = 0;
const E_X = 1155;
const D_X = 2250;

export type BedFocus = 'b' | 'd' | 'both';

export function bedSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '-120 -2020 3650 2160');
  svg.setAttribute('class', 'bed-svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = `
    <rect class="bed-floor" x="-120" y="20" width="3650" height="60" rx="30"/>
    <rect class="bed-mattress" x="330" y="-1110" width="2745" height="170" rx="60"/>
    <ellipse class="bed-pillow" cx="640" cy="-1175" rx="250" ry="120"/>
    <g class="bed-beaver">
      <circle cx="560" cy="-1500" r="70" class="ear"/><circle cx="830" cy="-1500" r="70" class="ear"/>
      <ellipse cx="700" cy="-1360" rx="230" ry="200" class="face"/>
      <ellipse cx="740" cy="-1290" rx="110" ry="75" class="muzzle"/>
      <path d="M600 -1390 q35 30 70 0 M760 -1390 q35 30 70 0" class="lid"/>
      <ellipse cx="760" cy="-1330" rx="40" ry="28" class="nose"/>
    </g>
    <path class="bed-blanket" d="M980 -1120 Q1000 -1330 1250 -1330 H3040 Q3075 -1330 3075 -1290 V-1080 H980 Z"/>
    <g class="bed-letter bed-b"><path d="${B_PATH}" transform="${glyphTransform('b', B_X)}"/></g>
    <g class="bed-letter bed-e"><path d="${E_PATH}" transform="translate(${E_X} 0) scale(1 -1)"/></g>
    <g class="bed-letter bed-d"><path d="${B_PATH}" transform="${glyphTransform('d', D_X)}"/></g>
    <g class="zzz"><text x="1000" y="-1700">z</text><text x="1150" y="-1850">z</text></g>`;
  return svg;
}

/** Het bed met (optioneel) twee aantikbare helften: links = b (hoofdeinde), rechts = d. */
export function bedEl(focus: BedFocus = 'both', withSides = false): { el: HTMLElement; sides: Record<'b' | 'd', HTMLButtonElement> | null } {
  const wrap = document.createElement('div');
  wrap.className = `bed focus-${focus}`;
  wrap.append(bedSvg());
  if (!withSides) return { el: wrap, sides: null };
  const side = (letter: 'b' | 'd') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `bed-side side-${letter}`;
    b.dataset.side = letter;
    b.setAttribute('aria-label', letter === 'b' ? 'hoofdeinde' : 'voeteneinde');
    return b;
  };
  const sides = { b: side('b'), d: side('d') };
  wrap.append(sides.b, sides.d);
  return { el: wrap, sides };
}
