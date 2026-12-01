/**
 * Overtrekken met de vinger (plan §3.4, fase 2c). De letter staat groot als grijze lijnen
 * (stok en bal), met een groene startstip, een nummer per lijn en een pijl voor de richting.
 * Wat het kind goed overtrekt kleurt mee. Keurt nooit af: verkeerd om, op de verkeerde plek
 * beginnen of ernaast kleurt niets. Elke mislukte veeg telt als poging: na de eerste wijst de hand
 * meteen de startstip aan, na 3 pogingen tekent de bever die lijn voor (en is hij klaar).
 */
import type { BD } from '../lang/generate';
import { advance, lift, nearStart, strokesFor, TRACE_START, type Point, type TraceProgress } from '../lang/strokes';
import type { BdInteraction, InteractionCallbacks } from './interactions';
import { reducedMotion } from './motion';
import { wait } from './hand';

const SVG_NS = 'http://www.w3.org/2000/svg';
/** Hoe dicht (in schermpixels) de vinger bij de lijn moet blijven. */
const TOLERANCE_PX = 44;
/** Na zoveel keer loslaten zonder de lijn af te maken: voordoen en die lijn als klaar. */
const HELP_AFTER_LIFTS = 3;

const toD = (pts: readonly Point[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(0)} ${p.y.toFixed(0)}`).join(' ');

export interface TraceHelp {
  /** Wijs nu de startstip aan (na een veeg die niet lukte). */
  pointAtStart(target: HTMLElement): void;
  /** De bever doet de lijn voor (houding wijzen). */
  beaverShows(): void;
}

export interface TraceInteraction extends BdInteraction {
  /** Voordoen: een stip loopt de lijnen langs en kleurt ze; daarna weer leeg. */
  demo(): Promise<void>;
}

export function traceInteraction(letter: BD, cb: InteractionCallbacks, help?: TraceHelp): TraceInteraction {
  const strokes = strokesFor(letter);
  let progress: TraceProgress = TRACE_START;
  let tracking = false;
  let lifts = 0;
  let busy = false;
  /** De vinger die nu telt (een tweede vinger of de handpalm wordt genegeerd). */
  let activePointer: number | null = null;
  let downAt: Point | null = null;
  let moved = 0;
  /** In deze veeg is al een lijn afgemaakt: doorbewegen en loslaten is dan geen mislukte poging. */
  let finishedInSwipe = false;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '-180 -1760 1515 1880');
  svg.setAttribute('class', `trace-svg trace-${letter}`);
  svg.setAttribute('aria-label', 'Overtrekken');
  const g = (cls: string) => {
    const el = document.createElementNS(SVG_NS, 'g');
    el.setAttribute('class', cls);
    svg.append(el);
    return el;
  };
  const guides = g('trace-guides');
  const inks = g('trace-inks');
  const marks = g('trace-marks');
  const ink: SVGPathElement[] = [];
  strokes.forEach((pts, i) => {
    const guide = document.createElementNS(SVG_NS, 'path');
    guide.setAttribute('d', toD(pts));
    guide.setAttribute('class', 'trace-guide');
    guides.append(guide);
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('class', 'trace-ink');
    inks.append(path);
    ink.push(path);
    // Nummer bij het begin, pijl een stukje verder in de schrijfrichting.
    const [a, b] = [pts[0], pts[Math.min(6, pts.length - 1)]];
    // Nummer buiten de lijnen: bij een stok opzij (weg van het bolletje), bij een bolletje
    // naar buiten vanaf het middelpunt.
    const label = document.createElementNS(SVG_NS, 'text');
    const last = pts[pts.length - 1];
    // Een stok is recht (ook het middelste punt ligt op dezelfde x); een rondje eindigt waar het begint.
    const mid = pts[Math.floor(pts.length / 2)];
    const isStick = Math.abs(last.x - a.x) < 1 && Math.abs(mid.x - a.x) < 1;
    let lx: number;
    let ly: number;
    if (isStick) {
      lx = a.x + (a.x < 577 ? -150 : 150);
      ly = a.y + 70;
    } else {
      // Bolletje: het nummer boven het bolletje, aan de bolletjeskant van de stok.
      const cx = pts.reduce((sum, q) => sum + q.x, 0) / pts.length;
      const top = Math.min(...pts.map((q) => q.y));
      lx = cx;
      ly = top - 160;
    }
    label.setAttribute('x', String(lx));
    label.setAttribute('y', String(ly));
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('class', 'trace-number');
    label.textContent = String(i + 1);
    marks.append(label);
    const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    const arrow = document.createElementNS(SVG_NS, 'path');
    arrow.setAttribute('d', 'M-70 -60 L40 0 L-70 60');
    arrow.setAttribute('class', 'trace-arrow');
    arrow.setAttribute('transform', `translate(${b.x} ${b.y}) rotate(${angle})`);
    marks.append(arrow);
  });
  const start = document.createElementNS(SVG_NS, 'circle');
  start.setAttribute('r', '95');
  start.setAttribute('class', 'trace-start');
  svg.append(start);
  // Een gewoon element voor de wijzende hand (die kan niet naar een SVG-cirkel wijzen).
  const startTarget = document.createElement('span');
  startTarget.className = 'trace-start-target';

  function render(): void {
    strokes.forEach((pts, i) => {
      const upto = i < progress.stroke || progress.done ? pts.length - 1 : i === progress.stroke ? progress.point : -1;
      ink[i].setAttribute('d', upto > 0 ? toD(pts.slice(0, upto + 1)) : '');
    });
    const s = strokes[progress.stroke][0];
    start.setAttribute('cx', String(s.x));
    start.setAttribute('cy', String(s.y));
    start.style.display = progress.done ? 'none' : '';
    // De doelplek voor de hand meebewegen met de startstip.
    const box = start.getBoundingClientRect();
    const host = wrap.getBoundingClientRect();
    startTarget.style.left = `${box.left - host.left}px`;
    startTarget.style.top = `${box.top - host.top}px`;
    startTarget.style.width = `${box.width}px`;
    startTarget.style.height = `${box.height}px`;
  }

  function toSvg(e: PointerEvent): { p: Point; tol: number } | null {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { p: { x: pt.x, y: pt.y }, tol: TOLERANCE_PX / m.a };
  }

  function finishIfDone(): void {
    render();
    if (progress.done) {
      tracking = false;
      cb.feedback('place');
      cb.solved();
    }
  }

  async function animateStroke(i: number): Promise<void> {
    const pts = strokes[i];
    const stepMs = reducedMotion() ? 0 : 1100 / pts.length;
    for (let k = 1; k < pts.length; k++) {
      ink[i].setAttribute('d', toD(pts.slice(0, k + 1)));
      if (stepMs) await wait(stepMs);
    }
  }

  async function attemptFailed(): Promise<void> {
    lifts++;
    render();
    if (lifts < HELP_AFTER_LIFTS) {
      help?.pointAtStart(startTarget);
      return;
    }
    // Nooit vastlopen: de bever tekent deze lijn en dan is hij klaar.
    help?.beaverShows();
    busy = true;
    await animateStroke(progress.stroke);
    busy = false;
    lifts = 0;
    progress = progress.stroke + 1 >= strokes.length ? { ...progress, done: true } : { stroke: progress.stroke + 1, point: 0, done: false };
    finishIfDone();
  }

  svg.addEventListener('pointerdown', (e) => {
    if (busy || progress.done || activePointer !== null) return;
    const at = toSvg(e);
    if (!at) return;
    activePointer = e.pointerId;
    downAt = at.p;
    moved = 0;
    finishedInSwipe = false;
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      /* niet erg */
    }
    // Alleen bij de startstip begint het meekleuren; elders telt de veeg wel als poging.
    tracking = nearStart(strokes, progress, at.p, at.tol);
    if (tracking) cb.feedback('tap');
  });
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointer) return;
    const at = toSvg(e);
    if (!at) return;
    if (downAt) moved = Math.max(moved, Math.hypot(at.p.x - downAt.x, at.p.y - downAt.y) / at.tol);
    if (!tracking) return;
    const before = progress.stroke;
    progress = advance(strokes, progress, at.p, at.tol);
    if (progress.stroke !== before && !progress.done) {
      // Lijn af: even loslaten en bij de volgende startstip opnieuw beginnen. Deze veeg telt niet
      // als mislukte poging (activePointer blijft tot loslaten, maar tracking staat uit).
      tracking = false;
      finishedInSwipe = true;
      lifts = 0;
      cb.feedback('place');
    }
    finishIfDone();
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    const wasTracking = tracking;
    tracking = false;
    if (progress.done || busy) return;
    if (wasTracking) {
      // Lijn niet afgemaakt (een afgemaakte lijn zette `tracking` al uit): opnieuw, telt als poging.
      progress = lift(progress);
      void attemptFailed();
    } else if (moved > 1 && !finishedInSwipe) {
      // Een echte veeg op de verkeerde plek (bv. bij de d eerst de stok): ook een poging.
      void attemptFailed();
    }
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);

  const wrap = document.createElement('div');
  wrap.className = 'trace-task';
  wrap.append(svg, startTarget);
  requestAnimationFrame(render);
  window.addEventListener('resize', render);

  return {
    el: wrap,
    hintTargets: () => {
      if (progress.done) return [];
      render(); // plek van de startstip bijwerken (indeling kan verschoven zijn)
      return [startTarget];
    },
    async demo() {
      busy = true;
      render();
      for (let i = 0; i < strokes.length; i++) {
        start.setAttribute('cx', String(strokes[i][0].x));
        start.setAttribute('cy', String(strokes[i][0].y));
        await animateStroke(i);
        await wait(300);
      }
      await wait(600);
      progress = TRACE_START;
      busy = false;
      render();
    },
    destroy: () => window.removeEventListener('resize', render),
  };
}
