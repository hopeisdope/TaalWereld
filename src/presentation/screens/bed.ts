/**
 * Eén ronde in het bed (b/d). De opdrachten komen kant-en-klaar uit `lang/generate`; dit
 * scherm toont ze, regelt voordoen → zelf proberen, feedback en het anker.
 *
 * - Voordoen (👀): de hand tikt de goede antwoorden aan; het kind kijkt. Telt niet mee.
 * - Zelf proberen (🙋): het kind doet het; na 5 s niets doen komt de hand. Telt niet mee.
 * - Gewone opdracht: geen hand (die zou het antwoord verklappen). In stap 4–5 pulseert na
 *   8 s de 🛏️-knop. Alleen de eerste poging telt.
 */
import { counts, type BdTask, type Step } from '../../lang/generate';
import { KEYWORDS, lookup } from '../../lang/lexicon';
import type { AnchorMode } from '../../state/bd';
import { bedEl, type BedFocus } from '../bed';
import { bigButton, el } from '../dom';
import { floatingHand, wait } from '../hand';
import { handsSvg } from '../hands';
import { letterSvg } from '../letters';
import { mouthSvg } from '../mouth';
import { hearInteraction, huntInteraction, readInteraction, sortInteraction, type BdInteraction, type InteractionCallbacks } from '../interactions';
import { mascot, setPose } from '../mascot';
import { houseSvg } from '../portal';
import { pictureEl } from '../pictures';
import { traceInteraction, type TraceHelp } from '../trace';
import type { SoundName } from '../sound';
import { BACK_LABEL } from '../texts';
import type { Screen } from './types';

/** `trace` = overtrekken aan het eind van stap 1–2: telt niet mee, hulphand mag. */
export type RoundMode = 'watch' | 'try' | 'task' | 'trace';

export interface BedRoundOptions {
  step: Step;
  tasks: readonly BdTask[];
  /** Eerste twee opdrachten zijn voordoen en zelf proberen. */
  demo: boolean;
  /** Ankerstand vóór elke opdracht (kan veranderen na fouten). */
  anchor(): AnchorMode;
  /** Laat het klanksignaal van de opdracht horen (opname of kernwoord). */
  signal(task: BdTask): void;
  /** Na een goed antwoord (bv. het woord uitspreken bij lezen). */
  afterSolved(task: BdTask): void;
  onDemoSeen(): void;
  /** Overtrekken eerst voordoen (eerste keer)? */
  traceDemo: boolean;
  onTraceDemoSeen(): void;
  onTaskDone(task: BdTask, firstAttemptCorrect: boolean): void;
  /** Ronde klaar: eerst bewaren, dan vieren. */
  onRoundDone(mistakes: number): void;
  onFinish(): void;
  onQuit(): void;
  sound(name: SoundName): void;
}

const IDLE_HAND_MS = 5000;
const IDLE_ANCHOR_MS = 8000;
const NEXT_MS = 900;
/** Het hulpvenster sluit vanzelf na zo lang (of met een tik). */
const POP_MS = 6000;

export function bedRoundScreen(opts: BedRoundOptions): Screen {
  const { tasks, step } = opts;
  /** Alleen gewone opdrachten krijgen een stip (geen voorbeeld, geen overtrekken). */
  const countedIdx = tasks.map((_t, i) => i).filter((i) => modeOf(i) === 'task');
  const counted = countedIdx.length;
  let index = 0;
  let mistakes = 0;
  let destroyed = false;
  let idleTimer: number | undefined;
  let current: BdInteraction | null = null;

  const root = el('main', { class: `screen bed-round step-${step}` });
  const hand = floatingHand(root);
  const beaver = mascot('idle', 'round-beaver');

  const quit = bigButton(houseSvg(), () => opts.onQuit(), 'icon-button quit-button');
  quit.setAttribute('aria-label', BACK_LABEL);
  const dots = el('div', { class: 'dots', 'aria-hidden': 'true' }, ...Array.from({ length: counted }, () => el('span', { class: 'dot' })));
  const replay = bigButton('🔊', () => opts.signal(tasks[index]), 'icon-button replay-button');
  replay.setAttribute('aria-label', 'Nog een keer');
  const anchorButton = bigButton('🛏️', () => showAnchorPop(focusFor(tasks[index])), 'icon-button anchor-button');
  anchorButton.setAttribute('aria-label', 'Het bed');
  const badge = el('div', { class: 'mode-badge', 'aria-hidden': 'true' });
  const topbar = el('div', { class: 'topbar' }, quit, badge, dots, el('div', { class: 'topbar-right' }, anchorButton, replay));

  const anchorArea = el('div', { class: 'anchor-area' });
  const signalArea = el('div', { class: 'signal-area' });
  const taskArea = el('div', { class: 'task-area' });
  root.append(topbar, anchorArea, signalArea, taskArea, el('div', { class: 'beaver-corner' }, beaver), hand.el);

  function focusFor(task: BdTask): BedFocus {
    return task.kind === 'hunt' ? task.target : task.kind === 'trace' ? task.letter : 'both';
  }

  /**
   * Hulp bij twijfel: het bed groot, met de mondjes (b met de lippen, d met de tong) en het
   * handen-bed (zoals het kind naar zijn eigen handen kijkt). Tik ergens om te sluiten.
   *
   * Eén letter tegelijk (plan §3.2): in stap 1–2 alleen de letter van de opdracht — het bed met
   * de andere kant gedimd, één mondje, geen handen-bed. Alles samen pas vanaf stap 3.
   */
  function showAnchorPop(focus: BedFocus): void {
    anchorButton.classList.remove('pulse');
    const mouthCell = (l: 'b' | 'd') => el('div', { class: `mouth-cell mouth-cell-${l}` }, el('span', { class: 'letter-line' }, letterSvg(l)), mouthSvg(l));
    const help =
      focus === 'both'
        ? el('div', { class: 'mouth-row' }, mouthCell('b'), handsSvg(), mouthCell('d'))
        : el('div', { class: 'mouth-row single' }, mouthCell(focus));
    const pop = el('div', { class: 'anchor-pop', role: 'dialog', 'aria-label': 'Het bed' }, el('div', { class: 'anchor-card' }, bedEl(focus).el, help));
    pop.addEventListener('click', () => pop.remove());
    root.append(pop);
    window.setTimeout(() => pop.remove(), POP_MS);
  }

  function clearIdle(): void {
    window.clearTimeout(idleTimer);
    hand.hide();
    anchorButton.classList.remove('pulse');
  }

  function armIdle(mode: RoundMode): void {
    clearIdle();
    // Zelf proberen en overtrekken: hand na 5 s (bij overtrekken wijst hij alleen de startstip aan).
    if (mode === 'try' || mode === 'trace') idleTimer = window.setTimeout(() => hand.pointAt(current?.hintTargets()[0] ?? null), IDLE_HAND_MS);
    else if (mode === 'task' && opts.anchor() === 'button' && step >= 4) idleTimer = window.setTimeout(() => anchorButton.classList.add('pulse'), IDLE_ANCHOR_MS);
  }

  root.addEventListener('pointerdown', () => {
    const mode = modeOf(index);
    if (mode !== 'watch') armIdle(mode);
  });

  function modeOf(i: number): RoundMode {
    if (!counts(tasks[i])) return 'trace';
    if (!opts.demo) return 'task';
    return i === 0 ? 'watch' : i === 1 ? 'try' : 'task';
  }

  /** Stip van deze opdracht; bij overtrekken: alle stippen klaar. */
  function dotIndex(i: number): number {
    const k = countedIdx.indexOf(i);
    return k >= 0 ? k : countedIdx.filter((j) => j < i).length;
  }

  function showTask(i: number): void {
    if (destroyed) return;
    const task = tasks[i];
    const mode = modeOf(i);
    let taskMistakes = 0;
    let solved = false;
    current?.destroy?.();
    clearIdle();
    setPose(beaver, mode === 'watch' ? 'point' : 'idle');
    root.dataset.mode = mode;
    root.dataset.kind = task.kind;
    badge.textContent = mode === 'watch' ? '👀' : mode === 'try' ? '🙋' : mode === 'trace' ? '✍️' : '';
    [...dots.children].forEach((d, k) => {
      d.classList.toggle('now', k === dotIndex(i));
      d.classList.toggle('done', k < dotIndex(i));
    });

    // Anker: stap 1–3 vast in beeld (sorteren heeft het bed al als speelveld).
    const anchor = opts.anchor();
    // Het vaste bed is ook aan te tikken: dan komt de grote hulp met mondjes en handen.
    const fixedBed = anchor === 'fixed' && task.kind !== 'sort' ? bigButton(bedEl(focusFor(task)).el, () => showAnchorPop(focusFor(task)), 'anchor-tap') : null;
    fixedBed?.setAttribute('aria-label', 'Het bed');
    anchorArea.replaceChildren(fixedBed ?? '');
    // Bij sorteren is het bed het speelveld; de 🛏️-knop geeft daar de volledige hulp.
    anchorButton.hidden = anchor === 'fixed' && task.kind !== 'sort';
    replay.hidden = task.kind === 'sort' || task.kind === 'read' || task.kind === 'trace';

    // Klanksignaal: kernwoord-plaatje bij zoeken (opname of woord klinkt erbij).
    signalArea.replaceChildren();
    if (task.kind === 'hunt') {
      const keyword = lookup(KEYWORDS[task.target])!;
      const card = bigButton(
        [pictureEl(keyword.picture!, 'signal-picture'), el('span', { class: 'speaker', 'aria-hidden': 'true' }, '🔊'), el('span', { class: 'signal-mouth' }, mouthSvg(task.target))],
        () => opts.signal(task),
        'signal-card',
      );
      card.setAttribute('aria-label', 'Luister');
      card.dataset.signal = task.target;
      signalArea.append(card);
    }

    const cb: InteractionCallbacks = {
      mistake() {
        if (solved) return;
        taskMistakes++;
        setPose(beaver, 'point');
        opts.sound('retry');
        armIdle(mode);
      },
      solved() {
        if (solved) return;
        solved = true;
        clearIdle();
        setPose(beaver, 'happy');
        opts.sound('correct');
        opts.afterSolved(task);
        if (mode === 'watch') opts.onDemoSeen();
        if (mode === 'task') {
          mistakes += taskMistakes;
          opts.onTaskDone(task, taskMistakes === 0);
        }
        root.classList.add('solved');
        window.setTimeout(() => {
          if (destroyed) return; // kind tikte op 🏠 tijdens het vieren
          root.classList.remove('solved');
          next();
        }, NEXT_MS);
      },
      feedback(kind) {
        opts.sound(kind);
      },
    };

    const traceHelp: TraceHelp = {
      pointAtStart: (target) => hand.pointAt(target),
      beaverShows: () => {
        hand.hide();
        setPose(beaver, 'point');
      },
    };
    current = makeInteraction(task, cb, traceHelp);
    taskArea.replaceChildren(current.el);
    taskArea.classList.toggle('watching', mode === 'watch');
    if (task.kind === 'hunt' || task.kind === 'hear') opts.signal(task);
    if (mode === 'watch') void runDemo();
    else if (task.kind === 'trace' && opts.traceDemo && 'demo' in current) void traceDemo(current as ReturnType<typeof traceInteraction>);
    else armIdle(mode);
  }

  /** Overtrekken de eerste keer: de bever doet het eerst voor, daarna het kind. */
  async function traceDemo(trace: ReturnType<typeof traceInteraction>): Promise<void> {
    setPose(beaver, 'point');
    badge.textContent = '👀';
    taskArea.classList.add('watching');
    await trace.demo();
    if (destroyed) return;
    opts.onTraceDemoSeen();
    taskArea.classList.remove('watching');
    badge.textContent = '✍️';
    setPose(beaver, 'idle');
    armIdle('trace');
  }

  async function runDemo(): Promise<void> {
    await wait(1200);
    for (let guard = 0; guard < 20 && !destroyed; guard++) {
      const [target] = current?.hintTargets() ?? [];
      if (!target) break;
      hand.pointAt(target);
      await wait(900);
      if (destroyed) return;
      target.click();
      await wait(500);
    }
    hand.hide();
  }

  function next(): void {
    index++;
    if (index < tasks.length) return showTask(index);
    opts.onRoundDone(mistakes);
    opts.onFinish();
  }

  showTask(0);

  return {
    el: root,
    destroy() {
      destroyed = true;
      clearIdle();
      current?.destroy?.();
    },
  };
}

function makeInteraction(task: BdTask, cb: InteractionCallbacks, help?: TraceHelp): BdInteraction {
  switch (task.kind) {
    case 'hunt':
      return huntInteraction(task, cb);
    case 'sort':
      return sortInteraction(task, cb);
    case 'hear':
      return hearInteraction(task, cb);
    case 'read':
      return readInteraction(task, cb);
    case 'trace':
      return traceInteraction(task.letter, cb, help);
  }
}
