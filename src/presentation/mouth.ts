/**
 * Mondjes bij de klank (plan §3.1): /b/ maak je met je lippen (lippen op elkaar, dan een
 * plofje), /d/ met je tong achter je tanden. Een klein plaatje naast de letter of het kernwoord.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

const MOUTHS: Record<'b' | 'd' | 'p', string> = {
  // Lippen op elkaar (b en p: allebei met de lippen; p is de fluister-b).
  b: `<ellipse cx="50" cy="50" rx="40" ry="22" class="lips"/><path d="M14 50 Q50 58 86 50" class="lip-line"/>`,
  p: `<ellipse cx="50" cy="50" rx="40" ry="22" class="lips"/><path d="M14 50 Q50 58 86 50" class="lip-line"/>`,
  // Open mond, tanden boven, tongpunt tegen de tanden (top van de boog op y = 42 = onderkant tanden).
  d: `<ellipse cx="50" cy="50" rx="40" ry="28" class="lips"/><ellipse cx="50" cy="52" rx="30" ry="19" class="inside"/>
      <rect x="28" y="33" width="44" height="9" rx="3" class="teeth"/>
      <path d="M26 66 Q50 18 74 66 Z" class="tongue"/>`,
};

export function mouthSvg(letter: 'b' | 'd' | 'p'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', `mouth-svg mouth-${letter}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = MOUTHS[letter];
  return svg;
}
