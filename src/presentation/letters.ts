/**
 * b, d en p als eigen SVG-letters (plan §6). De vorm is de b uit Andika (OFL); d is daar het
 * exacte spiegelbeeld van (links-rechts), p de b op zijn kop (boven-onder). Zo ziet het kind
 * overal precies dezelfde vorm, ook midden in een woord, en zijn b en d echt elkaars spiegel.
 *
 * Coördinaten in font-eenheden (2048 per em, y omhoog). De viewBox loopt van de stokhoogte
 * (1700) tot onder de basislijn (−600), zodat b, d en p in een woord op dezelfde basislijn staan.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Andika 'b' (stok links, buik rechts). */
export const B_PATH =
  'M130 1600H330Q330 1490 330.0 1365.5Q330 1241 330.0 1127.0Q330 1013 330.0 931.5Q330 850 330 825Q400 917 494.5 978.5Q589 1040 715 1040Q816 1040 894.0 976.0Q972 912 1016.0 799.0Q1060 686 1060 540Q1060 369 1000.0 242.0Q940 115 831.5 45.0Q723 -25 575 -25Q454 -25 347.0 5.5Q240 36 145 65Q145 106 145.0 186.0Q145 266 145.0 370.0Q145 474 145.0 586.0Q145 698 145.0 804.5Q145 911 145.0 996.5Q145 1082 145 1130Q145 1202 144.5 1290.0Q144 1378 141.0 1461.0Q138 1544 130 1600ZM330 585V185Q404 154 457.5 142.0Q511 130 575 130Q708 130 794.0 233.0Q880 336 880 505Q880 672 821.5 768.5Q763 865 655 865Q562 865 471.5 787.5Q381 710 330 585Z';
/** Andika 'e' (alleen voor het bed-woord). */
export const E_PATH =
  'M989 485H245V625H810Q810 754 739.5 822.0Q669 890 560 890Q429 890 354.5 797.0Q280 704 280 505Q280 320 370.5 230.0Q461 140 600 140Q697 140 790.5 162.5Q884 185 975 240L995 75Q889 20 790.0 -2.5Q691 -25 575 -25Q448 -25 338.5 34.0Q229 93 162.0 209.0Q95 325 95 495Q95 661 153.5 783.0Q212 905 319.5 972.5Q427 1040 575 1040Q699 1040 779.5 998.0Q860 956 906.0 886.0Q952 816 971.0 731.5Q990 647 990 563Q990 550 990.0 524.5Q990 499 989 485Z';

export const ADVANCE = 1155;
export const E_ADVANCE = 1095;
export const X_HEIGHT = 1040;
const TOP = 1700;
const BOTTOM = -600;
const UPM = 2048;

export type MirrorLetter = 'b' | 'd' | 'p';

/**
 * Tweede lettervorm van de b: "stok en bal" (een rechte stok met een rond bolletje), als lijnen.
 * Zelfde breedte en basislijn als de Andika-b, dus d en p ontstaan met dezelfde spiegelingen.
 * Dit zijn ook de lijnen voor het overtrekken: eerst de stok, dan het bolletje.
 */
export const FORM2 = { stickX: 240, stickTop: 1515, stickBottom: 60, bowlX: 650, bowlY: 500, bowlR: 410, stroke: 170 } as const;
const FORM2_SHAPE = `<path d="M${FORM2.stickX} ${FORM2.stickTop} V${FORM2.stickBottom}"/><circle cx="${FORM2.bowlX}" cy="${FORM2.bowlY}" r="${FORM2.bowlR}"/>`;

/**
 * SVG-transform die de b-contour (font-eenheden, y omhoog) in SVG-coördinaten (y omlaag)
 * zet als b, d of p. Puur; ook gebruikt door de test op spiegeling.
 */
export function glyphTransform(letter: MirrorLetter, dx = 0): string {
  switch (letter) {
    case 'b':
      return `translate(${dx} 0) scale(1 -1)`;
    case 'd':
      return `translate(${dx + ADVANCE} 0) scale(-1 -1)`;
    case 'p':
      // Spiegel om het midden van de x-hoogte; daarna y omlaag: y_svg = y_font − x-hoogte.
      return `translate(${dx} ${-X_HEIGHT})`;
  }
}

export function isMirrorLetter(g: string): g is MirrorLetter {
  return g === 'b' || g === 'd' || g === 'p';
}

/** Losse letter als SVG; breedte en hoogte in em, zodat hij met de tekst meeschaalt. */
export function letterSvg(letter: MirrorLetter, extraClass = '', form: 1 | 2 = 1): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 ${-TOP} ${ADVANCE} ${TOP - BOTTOM}`);
  svg.setAttribute('class', `glyph glyph-${letter} ${extraClass}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.style.width = `${ADVANCE / UPM}em`;
  svg.style.height = `${(TOP - BOTTOM) / UPM}em`;
  svg.style.verticalAlign = `${BOTTOM / UPM}em`;
  svg.innerHTML =
    form === 1
      ? `<path d="${B_PATH}" transform="${glyphTransform(letter)}"/>`
      : `<g class="form2" transform="${glyphTransform(letter)}" stroke-width="${FORM2.stroke}">${FORM2_SHAPE}</g>`;
  if (form === 2) svg.classList.add('form-2');
  return svg;
}

/**
 * Een woord in de leesletter: b, d en p als SVG, de rest in het lettertype.
 * `data-word` maakt het woord vindbaar voor tests zonder de tekst te lezen.
 */
export function wordEl(graphemes: readonly string[], extraClass = '', form: 1 | 2 = 1): HTMLElement {
  const span = document.createElement('span');
  span.className = `word ${extraClass}`.trim();
  span.dataset.word = graphemes.join('');
  span.setAttribute('aria-label', graphemes.join(''));
  for (const g of graphemes) {
    for (const ch of g) {
      if (isMirrorLetter(ch)) span.append(letterSvg(ch, '', form));
      else {
        const t = document.createElement('span');
        t.className = 'ch';
        t.setAttribute('aria-hidden', 'true');
        t.textContent = ch;
        span.append(t);
      }
    }
  }
  return span;
}

/**
 * Eén lettertegel-inhoud: b/d/p als SVG, andere letters als tekst. Altijd in een regel met
 * vaste regelhoogte, zodat elke letter op dezelfde basislijn staat (ook in een tegel).
 */
export function letterEl(g: string): Node {
  const line = document.createElement('span');
  line.className = 'letter-line';
  if (isMirrorLetter(g)) line.append(letterSvg(g));
  else {
    const t = document.createElement('span');
    t.className = 'ch';
    t.textContent = g;
    line.append(t);
  }
  return line;
}
