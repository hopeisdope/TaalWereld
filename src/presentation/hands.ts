/**
 * Het handen-bed (plan §3.1): twee vuisten met de duim omhoog, de knokkels tegen elkaar.
 * Getekend zoals het kind naar zijn **eigen** handen kijkt (handpalmen naar zich toe): de
 * linkerhand maakt een b (duim = stok links, vuist = bolletje rechts), de rechterhand een d.
 * Een beeld van voren zou spiegelen tot "d-e-b"; daarom nooit een foto of video van iemand anders.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Eén vuist met duim omhoog; `thumb` = aan welke kant de duim zit. */
function fist(x: number, thumb: 'left' | 'right'): string {
  // Vuist (het bolletje) en duim (de stok) sluiten aan: de duim loopt tot in de vuist.
  const palmX = thumb === 'left' ? x + 16 : x - 8;
  const thumbX = thumb === 'left' ? x : x + 52;
  const sleeve = `<rect x="${palmX + 10}" y="128" width="48" height="40" rx="10" class="sleeve"/>`;
  const palm = `<rect x="${palmX}" y="62" width="70" height="72" rx="32" class="skin palm"/>`;
  const thumbShape = `<rect x="${thumbX}" y="16" width="26" height="104" rx="13" class="skin thumb"/>`;
  const folds = [0, 1, 2].map((i) => `<path d="M${palmX + (thumb === 'left' ? 30 : 12)} ${84 + i * 15} h28" class="fold"/>`).join('');
  return sleeve + palm + thumbShape + folds;
}

export function handsSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 300 175');
  svg.setAttribute('class', 'hands-svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = `
    <g class="hand hand-b">${fist(52, 'left')}</g>
    <g class="hand hand-d">${fist(170, 'right')}</g>
    <path d="M86 92 H212" class="mattress-line"/>`;
  return svg;
}
