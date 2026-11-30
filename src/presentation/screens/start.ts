import { bigButton, el } from '../dom';
import { mascot } from '../mascot';
import { portalButton } from '../portal';
import { speak } from '../speech';
import { APP_NAME, PLAY, SPOKEN } from '../texts';
import type { Screen } from './types';

/**
 * Startscherm met één duidelijke actie: de grote speelknop. De bever wijst
 * ernaar. Het geluidsknopje is klein en zit in de hoek (voor ouders); links het
 * ouderknopje, rechtsboven het huisje naar de spelletjesportal.
 */
export function startScreen(sound: boolean, onPlay: () => void, onToggleSound: () => boolean, onParents?: () => void, onPortal?: () => void): Screen {
  const soundButton = bigButton(sound ? '🔊' : '🔇', () => {
    const on = onToggleSound();
    soundButton.textContent = on ? '🔊' : '🔇';
    soundButton.setAttribute('aria-pressed', String(on));
    if (on) speak(SPOKEN.welcome);
  }, 'icon-button small-corner');
  soundButton.setAttribute('aria-label', 'Geluid');
  soundButton.setAttribute('aria-pressed', String(sound));

  const parents = onParents ? bigButton('👪', onParents, 'icon-button small-corner left parent-entry') : null;
  parents?.setAttribute('aria-label', 'Voor ouders');

  const portal = onPortal ? portalButton(onPortal) : null;
  portal?.classList.add('start-portal');

  const play = bigButton(el('span', { class: 'play-triangle', 'aria-hidden': 'true' }), onPlay, 'play-button');
  play.setAttribute('aria-label', PLAY);

  return {
    el: el(
      'main',
      { class: 'screen start' },
      soundButton,
      parents,
      portal,
      el('h1', { class: 'title' }, APP_NAME),
      el('div', { class: 'play-row' }, mascot('point', 'start-beaver'), el('span', { class: 'point-right', 'aria-hidden': 'true' }, '👉'), play),
    ),
  };
}
