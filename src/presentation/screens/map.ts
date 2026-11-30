import { bigButton, el } from '../dom';
import { mascot } from '../mascot';
import { gearSvg, portalButton } from '../portal';
import { BACK_LABEL } from '../texts';
import type { Screen } from './types';

/**
 * De wereldkaart. Fase 0: alleen het bed, nog niet speelbaar (de bever slaapt).
 */
export function mapScreen(onBack: () => void, onPortal: () => void): Screen {
  const back = bigButton(gearSvg(), onBack, 'icon-button gear-button map-back');
  back.setAttribute('aria-label', BACK_LABEL);
  const portal = portalButton(onPortal);
  portal.classList.add('start-portal');
  return {
    el: el(
      'main',
      { class: 'screen map' },
      back,
      portal,
      el('div', { class: 'map-spot sleeping', 'data-spot': 'bed' }, mascot('sleep', 'map-beaver')),
    ),
  };
}
