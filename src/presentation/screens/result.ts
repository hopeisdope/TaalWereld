import { bigButton, el } from '../dom';
import { mascot } from '../mascot';
import { reducedMotion } from '../motion';
import type { Screen } from './types';

/**
 * Einde van een ronde: sterren (altijd minstens één), een nieuwe bouwsteen voor het huis van
 * de bever, en één grote ▶ terug naar de kaart.
 */
export function resultScreen(stars: 1 | 2 | 3, bricks: number, onNext: () => void): Screen {
  const row = el('div', { class: 'stars big', 'aria-label': `${stars} sterren` });
  for (let i = 0; i < 3; i++) row.append(el('span', { class: `star${i < stars ? ' on' : ''}`, 'aria-hidden': 'true', style: `--i:${i}` }, '⭐'));
  const next = bigButton(el('span', { class: 'play-triangle', 'aria-hidden': 'true' }), onNext, 'play-button');
  next.setAttribute('aria-label', 'Verder');
  const confetti = reducedMotion()
    ? null
    : el('div', { class: 'confetti', 'aria-hidden': 'true' }, ...Array.from({ length: 12 }, (_, i) => el('span', { style: `--x:${(i * 8.3) % 100}%;--d:${(i % 4) * 0.15}s` })));
  return {
    el: el(
      'main',
      { class: 'screen result' },
      confetti,
      row,
      el('div', { class: 'result-row' }, mascot('happy', 'result-beaver'), brickPile(bricks, true)),
      next,
    ),
  };
}

/** De stapel bouwstenen (stammetjes) van de bever; `fresh` = de bovenste is net verdiend. */
export function brickPile(bricks: number, fresh = false): HTMLElement {
  const shown = Math.min(bricks, 30);
  const pile = el('div', { class: 'brick-pile', 'aria-label': `${bricks} bouwstenen`, 'data-bricks': bricks });
  for (let i = 0; i < shown; i++) pile.append(el('span', { class: `brick${fresh && i === shown - 1 ? ' fresh' : ''}`, 'aria-hidden': 'true' }));
  return pile;
}
