import { BUILD_ID } from '../../pwa';
import type { StorageStatus } from '../../storage/storage';
import { bigButton, el } from '../dom';
import type { Screen } from './types';

export interface ParentActions {
  reset(): void;
  close(): void;
}

/**
 * Oudergedeelte (gewone tekst; het kind heeft het nooit nodig).
 * Fase 0: opslagstatus, versie en wissen in twee stappen.
 */
export function parentScreen(status: StorageStatus, actions: ParentActions): Screen {
  const confirm = el('div', { class: 'confirm', hidden: true });
  const resetBtn = bigButton('Voortgang wissen…', () => {
    confirm.hidden = false;
    resetBtn.hidden = true;
  }, 'text-button danger');
  const yes = bigButton('Ja, alles wissen', actions.reset, 'text-button danger');
  const no = bigButton('Nee', () => {
    confirm.hidden = true;
    resetBtn.hidden = false;
  }, 'text-button');
  confirm.append(el('p', {}, 'Weet je het zeker? Dit wist alleen de voortgang van TaalWereld, niet die van andere spelletjes.'), yes, no);

  const storageText =
    !status.lastSaveOk
      ? 'Opslaan lukt niet (privé-venster of volle opslag). Spelen kan wel, maar voortgang blijft niet bewaard.'
      : status.recovered === 'backup'
        ? 'De opgeslagen voortgang was beschadigd en is hersteld uit een reservekopie.'
        : status.recovered === 'reset'
          ? 'De opgeslagen voortgang was beschadigd; er is opnieuw begonnen.'
          : 'Voortgang wordt alleen op dit apparaat bewaard.';

  return {
    el: el(
      'main',
      { class: 'screen parent' },
      el(
        'div',
        { class: 'card parent-card' },
        el('h1', {}, 'Voor ouders'),
        el('section', {}, el('h2', {}, 'Opslag en privacy'), el('p', {}, storageText), el('p', { class: 'muted' }, `Versie: ${BUILD_ID}`)),
        el('section', {}, el('h2', {}, 'Wissen'), resetBtn, confirm),
        bigButton('Klaar', actions.close, 'text-button primary'),
      ),
    ),
  };
}
