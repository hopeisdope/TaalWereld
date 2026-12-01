import { EDITIONS, themeNumbers, type CurriculumChoice, type Edition } from '../../lang/curriculum';
import type { PlayableStep, Step } from '../../lang/generate';
import { LEXICON } from '../../lang/lexicon';
import { BUILD_ID } from '../../pwa';
import { ADAPTIVE_RULES, reportPercent, type AnchorMode, type BdState } from '../../state/bd';
import type { StorageStatus } from '../../storage/storage';
import { bigButton, el } from '../dom';
import { canRecord, forgetKlank, playKlank, startRecording, type Recorder } from '../klank';
import { wordEl } from '../letters';
import { pictureEl } from '../pictures';
import type { Screen } from './types';

export interface ParentInfo {
  status: StorageStatus;
  curriculum: CurriculumChoice;
  curriculumChosen: boolean;
  bd: BdState;
  playedStep: PlayableStep;
  maxStep: PlayableStep;
  anchor: AnchorMode;
  approvedPictures: readonly string[];
  dailyRound: boolean;
  recordings: readonly string[];
}

export interface ParentActions {
  setCurriculum(choice: CurriculumChoice): void;
  lockStep(step: Step | null): void;
  approvePicture(word: string, on: boolean): void;
  setDailyRound(on: boolean): void;
  recordingsChanged(): void;
  deleteRecording(id: string): void;
  reset(): void;
  close(): void;
}

const STEP_TEXT: Record<PlayableStep, string> = {
  0: 'Nog niets te spelen: met het ingestelde thema is de d nog niet geweest.',
  1: 'Stap 1 — alleen de d zoeken',
  2: 'Stap 2 — alleen de b zoeken',
  3: 'Stap 3 — b en d sorteren naar het bed',
  4: 'Stap 4 — woord horen, b of d kiezen',
  5: 'Stap 5 — plaatje zien, woord lezen (doos of boos)',
};

/** Uitspraaktips voor de opnamestudio (klanken, geen letternamen). */
const KLANK_TIPS: Record<'b' | 'd' | 'p', string> = {
  b: 'Kort, met je lippen en met stem: een korte plof. Geen “bee” en geen lange “buh”.',
  d: 'Kort, met je tong achter je tanden en met stem. Geen “dee” en geen lange “duh”.',
  p: 'Kort, met je lippen maar zonder stem (de fluister-b). Geen “pee”.',
};

/**
 * Oudergedeelte (gewone tekst; het kind heeft het nooit nodig): Lijn 3-editie en thema,
 * hoe het met b/d gaat, klanken inspreken, plaatjes nakijken, opslag en wissen.
 */
export function parentScreen(info: ParentInfo, actions: ParentActions): Screen {
  const studio = studioSection(info, actions);
  return {
    // Weg uit het oudergedeelte (Klaar, of opnieuw opbouwen na een keuze): microfoon altijd uit.
    destroy: () => studio.cancel(),
    el: el(
      'main',
      { class: 'screen parent' },
      el(
        'div',
        { class: 'card parent-card' },
        el('div', { class: 'parent-header' }, el('h1', {}, 'Voor ouders'), bigButton('Klaar', actions.close, 'text-button primary')),
        curriculumSection(info, actions),
        bdSection(info, actions),
        studio.el,
        picturesSection(info, actions),
        storageSection(info, actions),
      ),
    ),
  };
}

function curriculumSection(info: ParentInfo, actions: ParentActions): HTMLElement {
  const c = info.curriculum;
  const edition = el('select', { class: 'parent-select', 'aria-label': 'Editie' });
  edition.append(el('option', { value: 'veilig', selected: c.edition === 'veilig' }, 'Weet ik niet (veilige standaard)'));
  for (const [id, e] of Object.entries(EDITIONS)) edition.append(el('option', { value: id, selected: c.edition === id }, e.label));
  const theme = el('select', { class: 'parent-select', 'aria-label': 'Thema' });
  const fillThemes = () => {
    theme.replaceChildren();
    const ed = edition.value as Edition | 'veilig';
    theme.hidden = ed === 'veilig';
    if (ed === 'veilig') return;
    for (const n of themeNumbers(ed)) theme.append(el('option', { value: n, selected: c.edition === ed && c.theme === n }, ed === 'nieuw' && n === 0 ? 'Instapweek' : `Thema ${n}`));
  };
  fillThemes();
  const save = () => {
    const ed = edition.value as Edition | 'veilig';
    actions.setCurriculum(ed === 'veilig' ? { edition: 'veilig', theme: 3 } : { edition: ed, theme: Number(theme.value) });
  };
  edition.addEventListener('change', () => {
    fillThemes();
    save();
  });
  theme.addEventListener('change', save);
  return el(
    'section',
    {},
    el('h2', {}, 'Lijn 3: editie en thema'),
    !info.curriculumChosen
      ? el('p', { class: 'warning' }, 'Nog niet ingesteld. Tot dan gebruikt de app alleen letters die in beide edities t/m thema 3 zeker gehad zijn.')
      : null,
    el('p', {}, 'De app gebruikt alleen letters die de klas al heeft gehad (lezen en spellen apart). Vraag bij twijfel de leerkracht.'),
    el('div', { class: 'row' }, edition, theme),
    el('p', { class: 'muted' }, 'De volgorde van de nieuwe editie komt van aapnootlees.nl en is niet bij Malmberg nagekeken.'),
  );
}

function bdSection(info: ParentInfo, actions: ParentActions): HTMLElement {
  const pct = reportPercent(info.bd);
  const lock = el('select', { class: 'parent-select', 'aria-label': 'Stap vastzetten' });
  lock.append(el('option', { value: '', selected: !info.bd.locked }, 'Automatisch'));
  for (const s of [1, 2, 3, 4, 5] as Step[]) lock.append(el('option', { value: s, selected: info.bd.locked === s, disabled: s > info.maxStep }, `Vast op stap ${s}`));
  lock.addEventListener('change', () => actions.lockStep(lock.value ? (Number(lock.value) as Step) : null));
  const notes: (HTMLElement | null)[] = [];
  if (info.playedStep < info.bd.step && info.bd.step2From && info.playedStep === 1 && info.bd.step === 2)
    notes.push(el('p', { class: 'muted' }, `Stap 1 is gehaald. De b alleen begint op ${info.bd.step2From} (één letter per dag, zoals Lijn 3 adviseert).`));
  if (info.maxStep < info.bd.step) notes.push(el('p', { class: 'warning' }, `Met het ingestelde thema kan hooguit stap ${info.maxStep} (bijvoorbeeld: de b is nog niet geweest).`));
  return el(
    'section',
    {},
    el('h2', {}, 'b en d'),
    el('p', {}, el('strong', {}, STEP_TEXT[info.playedStep])),
    ...notes,
    el('p', {}, pct === null ? 'Nog te weinig gespeeld voor een percentage.' : `Laatste ${info.bd.report.length} keer: ${pct}% in één keer goed.`),
    el('p', {}, info.anchor === 'fixed' ? 'Het bed (ezelsbruggetje) staat nu vast in beeld.' : 'Het bed is nu alleen op te vragen met de 🛏️-knop.'),
    el(
      'p',
      { class: 'muted' },
      `Volgende stap bij ${ADAPTIVE_RULES.promoteAt} van de laatste ${ADAPTIVE_RULES.window} goed; een stap terug bij minder dan ${ADAPTIVE_RULES.demoteBelow} van ${ADAPTIVE_RULES.window}. Alleen de eerste poging telt.`,
    ),
    el('div', { class: 'row' }, lock),
    dailyToggle(info, actions),
  );
}

function dailyToggle(info: ParentInfo, actions: ParentActions): HTMLElement {
  const box = el('input', { type: 'checkbox', checked: info.dailyRound }) as HTMLInputElement;
  box.addEventListener('change', () => actions.setDailyRound(box.checked));
  return el(
    'label',
    { class: 'toggle' },
    box,
    ' Dagelijks rondje: de eerste keer spelen op een dag begint meteen met één rondje in het bed (± 1 minuut). Kort en vaak werkt beter dan lang.',
  );
}

function studioSection(info: ParentInfo, actions: ParentActions): { el: HTMLElement; cancel(): void } {
  const section = el(
    'section',
    {},
    el('h2', {}, 'Klanken inspreken'),
    el(
      'p',
      {},
      'De iPad-stem zegt bij een losse letter de letternaam (“dee”), maar op school leert je kind de klank. Spreek hier de klanken in; ze blijven alleen op dit apparaat. Zonder opname hoort je kind het kernwoord (“doos”, “bal”).',
    ),
    el('p', { class: 'muted' }, 'Tip: neem op in de app op het beginscherm (die heeft eigen opslag), in een stille ruimte. Met de stil-schakelaar aan klinken opnames soms niet.'),
  );
  if (!canRecord()) {
    section.append(el('p', { class: 'warning' }, 'Opnemen kan niet op dit apparaat of in deze browser.'));
    return { el: section, cancel: () => undefined };
  }
  let active: { id: string; rec: Recorder; button: HTMLButtonElement } | null = null;
  for (const id of ['d', 'b', 'p'] as const) {
    const has = info.recordings.includes(id);
    const status = el('span', { class: `chip ${has ? 'good' : ''}` }, has ? 'opgenomen' : 'nog niet');
    const rec = bigButton('⏺ Opnemen', async () => {
      if (active?.id === id) {
        rec.disabled = true;
        const result = await active.rec.stop();
        active = null;
        rec.disabled = false;
        rec.textContent = '⏺ Opnemen';
        status.textContent = result === 'saved' ? 'opgenomen' : result === 'silent' ? 'niets gehoord, probeer opnieuw' : 'bewaren lukte niet';
        status.className = `chip ${result === 'saved' ? 'good' : 'extra'}`;
        if (result === 'saved') {
          actions.recordingsChanged();
          void playKlank(id);
        }
        return;
      }
      if (active) return;
      const r = await startRecording(id);
      if (!r) {
        status.textContent = 'geen toegang tot de microfoon';
        status.className = 'chip extra';
        return;
      }
      active = { id, rec: r, button: rec };
      rec.textContent = '⏹ Stop';
    }, 'text-button');
    const play = bigButton('▶ Luister', () => void playKlank(id), 'text-button');
    const del = bigButton('Wissen', () => {
      forgetKlank(id);
      actions.deleteRecording(id);
    }, 'text-button danger');
    section.append(
      el(
        'div',
        { class: 'klank-row', 'data-klank': id },
        el('div', { class: 'klank-letter' }, wordEl([id])),
        el('div', { class: 'klank-body' }, el('p', {}, KLANK_TIPS[id]), el('div', { class: 'row' }, rec, play, del, status)),
      ),
    );
  }
  return {
    el: section,
    cancel: () => {
      active?.rec.cancel();
      active = null;
    },
  };
}

function picturesSection(info: ParentInfo, actions: ParentActions): HTMLElement {
  const grid = el('div', { class: 'picture-check' });
  for (const w of LEXICON) {
    if (!w.picture) continue;
    const cell = el('div', { class: 'picture-cell' }, pictureEl(w.picture), wordEl(w.graphemes));
    if (w.pictureDoubt) {
      const box = el('input', { type: 'checkbox', checked: info.approvedPictures.includes(w.word) }) as HTMLInputElement;
      box.addEventListener('change', () => actions.approvePicture(w.word, box.checked));
      cell.append(el('label', { class: 'approve' }, box, ' goed genoeg om te lezen'));
    }
    grid.append(cell);
  }
  return el(
    'section',
    {},
    el('h2', {}, 'Plaatjes nakijken'),
    el(
      'p',
      {},
      'Noemt je kind elk plaatje met precies dit woord? Zo niet, laat het weten; dan komt er een ander plaatje. Twijfelgevallen worden pas in leesopdrachten gebruikt als je ze hier aanvinkt.',
    ),
    grid,
  );
}

function storageSection(info: ParentInfo, actions: ParentActions): HTMLElement {
  const { status } = info;
  const storageText = !status.lastSaveOk
    ? 'Opslaan lukt niet (privé-venster of volle opslag). Spelen kan wel, maar voortgang blijft niet bewaard.'
    : status.recovered === 'backup'
      ? 'De opgeslagen voortgang was beschadigd en is hersteld uit een reservekopie.'
      : status.recovered === 'reset'
        ? 'De opgeslagen voortgang was beschadigd; er is opnieuw begonnen.'
        : 'Voortgang en opnames worden alleen op dit apparaat bewaard. Er gaat niets naar internet.';
  const confirm = el('div', { class: 'confirm', hidden: true });
  const resetBtn = bigButton('Voortgang wissen…', () => {
    confirm.hidden = false;
    resetBtn.hidden = true;
  }, 'text-button danger');
  const yes = bigButton('Ja, voortgang wissen', actions.reset, 'text-button danger');
  const no = bigButton('Nee', () => {
    confirm.hidden = true;
    resetBtn.hidden = false;
  }, 'text-button');
  confirm.append(el('p', {}, 'Weet je het zeker? Dit wist de voortgang van TaalWereld (niet die van andere spelletjes); de voorbeelden komen weer. Instellingen, plaatjes en opnames blijven.'), yes, no);
  return el(
    'section',
    {},
    el('h2', {}, 'Opslag en privacy'),
    el('p', {}, storageText),
    el('p', { class: 'muted' }, `Versie: ${BUILD_ID}`),
    resetBtn,
    confirm,
  );
}
