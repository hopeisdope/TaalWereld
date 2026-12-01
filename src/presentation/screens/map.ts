import { bedEl } from '../bed';
import { bigButton, el } from '../dom';
import { mascot } from '../mascot';
import { gearSvg, portalButton } from '../portal';
import { BACK_LABEL } from '../texts';
import { brickPile } from './result';
import type { Screen } from './types';

/**
 * De wereldkaart. Fase 2a: alleen het bed (b/d). De bever staat ernaast en wijst; één tik op
 * het bed start een ronde. Eronder de stapel bouwstenen voor zijn huis. Valt er met de
 * ingestelde letters nog niets te spelen, dan slaapt de bever en is het bed dicht.
 */
export function mapScreen(bricks: number, open: boolean, onBed: () => void, onBack: () => void, onPortal: () => void): Screen {
  const back = bigButton(gearSvg(), onBack, 'icon-button map-back');
  back.setAttribute('aria-label', BACK_LABEL);
  const portal = portalButton(onPortal);
  portal.classList.add('start-portal');
  const bed = bigButton(bedEl('both').el, onBed, open ? 'map-spot suggested' : 'map-spot closed');
  bed.disabled = !open;
  bed.dataset.spot = 'bed';
  bed.setAttribute('aria-label', 'Het bed');
  return {
    el: el(
      'main',
      { class: 'screen map' },
      back,
      portal,
      el('div', { class: 'map-row' }, mascot(open ? 'point' : 'sleep', 'map-beaver'), open ? el('span', { class: 'point-right', 'aria-hidden': 'true' }, '👉') : null, bed),
      brickPile(bricks),
    ),
  };
}
