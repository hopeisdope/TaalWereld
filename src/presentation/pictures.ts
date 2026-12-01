/**
 * Plaatjes bij de woorden. Kernwoorden (doos, bal) en twijfelgevallen als eigen SVG:
 * emoji zien er op de iPad anders uit dan elders, en 📦 lijkt op iOS op een pakje ("pakje" roept
 * juist /p/ op). Overige plaatjes voorlopig als emoji; alles staat op de ouder-check-pagina.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

const SVGS: Record<string, string> = {
  // Open, lege kartonnen doos: geen strik, geen pakpapier.
  doos: `
    <path d="M14 40 L50 52 L86 40 L86 84 L50 96 L14 84 Z" fill="#c8955a" stroke="#8a5a2b" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M50 52 L50 96" stroke="#8a5a2b" stroke-width="2.5"/>
    <path d="M14 40 L50 28 L86 40 L50 52 Z" fill="#6b4421"/>
    <path d="M14 40 L2 22 L38 12 L50 28 Z" fill="#d9a86c" stroke="#8a5a2b" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M86 40 L98 22 L62 12 L50 28 Z" fill="#d9a86c" stroke="#8a5a2b" stroke-width="2.5" stroke-linejoin="round"/>`,
  // Speelbal met een paar vlakken (geen voetbal).
  bal: `
    <circle cx="50" cy="52" r="40" fill="#e53935"/>
    <path d="M50 12 A40 40 0 0 1 90 52 L50 52 Z" fill="#fdd835"/>
    <path d="M10 52 A40 40 0 0 0 50 92 L50 52 Z" fill="#1e88e5"/>
    <circle cx="50" cy="52" r="40" fill="none" stroke="#7a1f1c" stroke-width="2.5"/>
    <ellipse cx="36" cy="34" rx="9" ry="6" fill="#fff" opacity="0.6" transform="rotate(-30 36 34)"/>`,
  // Boos gezicht.
  boos: `
    <circle cx="50" cy="52" r="40" fill="#ff8a65" stroke="#bf360c" stroke-width="2.5"/>
    <path d="M28 36 L44 44 M72 36 L56 44" stroke="#3e2723" stroke-width="5" stroke-linecap="round"/>
    <circle cx="38" cy="52" r="5" fill="#3e2723"/><circle cx="62" cy="52" r="5" fill="#3e2723"/>
    <path d="M34 76 Q50 64 66 76" stroke="#3e2723" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  // Dak (twijfel: een los dak wordt al snel "huis"): groot rood dak, muurtje vaag.
  dak: `
    <rect x="24" y="56" width="52" height="34" fill="#e0e0e0" opacity="0.5"/>
    <path d="M6 60 L50 18 L94 60 Z" fill="#e53935" stroke="#8e1b18" stroke-width="3" stroke-linejoin="round"/>
    <path d="M22 50 L78 50 M30 40 L70 40 M40 30 L60 30" stroke="#8e1b18" stroke-width="2"/>`,
  // Beverdam: stammetjes in het water.
  dam: `
    <rect x="0" y="62" width="100" height="38" fill="#4fc3f7"/>
    <g fill="#8d6e63" stroke="#4e342e" stroke-width="2">
      <rect x="10" y="58" width="80" height="12" rx="6"/>
      <rect x="18" y="46" width="64" height="12" rx="6"/>
      <rect x="28" y="34" width="44" height="12" rx="6"/>
    </g>
    <path d="M4 82 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0" stroke="#e1f5fe" stroke-width="3" fill="none"/>`,
  // Pop.
  pop: `
    <circle cx="50" cy="26" r="16" fill="#ffccbc" stroke="#8d6e63" stroke-width="2"/>
    <path d="M34 22 Q50 2 66 22 Q60 12 50 12 Q40 12 34 22 Z" fill="#6d4c41"/>
    <circle cx="44" cy="26" r="2.4" fill="#3e2723"/><circle cx="56" cy="26" r="2.4" fill="#3e2723"/>
    <path d="M45 33 Q50 36 55 33" stroke="#c62828" stroke-width="2" fill="none"/>
    <path d="M36 44 H64 L76 88 H24 Z" fill="#ab47bc" stroke="#6a1b9a" stroke-width="2" stroke-linejoin="round"/>
    <path d="M36 50 L22 66 M64 50 L78 66" stroke="#ffccbc" stroke-width="6" stroke-linecap="round"/>`,
};

const EMOJI: Record<string, string> = {
  das: '👔',
  duim: '👍',
  deur: '🚪',
  duif: '🕊️',
  boom: '🌳',
  boot: '⛵',
  bus: '🚌',
  bel: '🔔',
  beer: '🐻',
  bot: '🦴',
  boek: '📖',
};

export function hasPicture(id: string): boolean {
  return id in SVGS || id in EMOJI;
}

/** Plaatje als element; `data-picture` maakt het vindbaar voor tests. */
export function pictureEl(id: string, extraClass = ''): HTMLElement {
  const wrap = document.createElement('span');
  wrap.className = `picture ${extraClass}`.trim();
  wrap.dataset.picture = id;
  wrap.setAttribute('aria-hidden', 'true');
  if (id in SVGS) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.innerHTML = SVGS[id];
    wrap.append(svg);
  } else {
    wrap.classList.add('emoji');
    wrap.textContent = EMOJI[id] ?? '❓';
  }
  return wrap;
}

export const PICTURE_IDS = [...Object.keys(SVGS), ...Object.keys(EMOJI)];
