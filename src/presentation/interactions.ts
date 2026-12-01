/**
 * Bedieningsvormen in het bed. Elke vorm meldt fouten en "opgelost" aan het scherm en geeft
 * via `hintTargets()` de volgende goede tik(ken), voor het voordoen en de hulphand.
 * Slepen heeft altijd een tik-alternatief (tegel aantikken, dan de bedkant).
 */
import type { BD, BdTask } from '../lang/generate';
import { bedEl } from './bed';
import { el } from './dom';
import { letterEl, wordEl } from './letters';
import { reducedMotion } from './motion';
import { lookup } from '../lang/lexicon';
import { pictureEl } from './pictures';

export interface InteractionCallbacks {
  /** Een foute tik of verkeerd losgelaten tegel. */
  mistake(): void;
  /** Alles goed: opdracht klaar. */
  solved(): void;
  feedback(kind: 'tap' | 'place' | 'drop-fail'): void;
}

export interface BdInteraction {
  el: HTMLElement;
  /** De volgende goede tik(ken), in volgorde. */
  hintTargets(): HTMLElement[];
  destroy?(): void;
}

function restartAnimation(node: Element, cls: string): void {
  node.classList.remove(cls);
  void (node as HTMLElement).offsetWidth;
  node.classList.add(cls);
}

/**
 * Feedback die ook zonder animatie zichtbaar is ("Beperk beweging"): een statische markering
 * (`hint-right`) die na even weer verdwijnt, naast de animatie.
 */
function markFor(node: Element, ms = 1400): void {
  node.classList.add('hint-right');
  window.setTimeout(() => node.classList.remove('hint-right'), ms);
}

/** Stap 1–2: tik alle d's (of b's). */
export function huntInteraction(task: Extract<BdTask, { kind: 'hunt' }>, cb: InteractionCallbacks): BdInteraction {
  const grid = el('div', { class: 'hunt-grid', role: 'group' });
  const found = new Set<number>();
  const tiles = task.tiles.map((g, i) => {
    const tile = el('button', { type: 'button', class: 'letter-tile', 'data-index': i, 'data-letter': g, 'aria-label': 'letter' }, letterEl(g));
    tile.addEventListener('click', () => {
      if (found.size === task.answer.length || tile.classList.contains('found') || tile.classList.contains('wrong')) return;
      if (task.answer.includes(i)) {
        found.add(i);
        tile.classList.add('found');
        cb.feedback('place');
        if (found.size === task.answer.length) cb.solved();
      } else {
        tile.classList.add('wrong');
        restartAnimation(tile, 'shake');
        cb.feedback('drop-fail');
        cb.mistake();
      }
    });
    grid.append(tile);
    return tile;
  });
  return {
    el: grid,
    hintTargets: () => task.answer.filter((i) => !found.has(i)).map((i) => tiles[i]),
  };
}

/** Stap 3: sleep (of tik) elke letter naar zijn kant van het bed. */
export function sortInteraction(task: Extract<BdTask, { kind: 'sort' }>, cb: InteractionCallbacks): BdInteraction {
  const { el: bed, sides } = bedEl('both', true);
  const tray = el('div', { class: 'sort-tray', role: 'group' });
  const placed = new Set<number>();
  let selected: HTMLButtonElement | null = null;
  const listeners: (() => void)[] = [];

  const tiles = task.tiles.map((g, i) => {
    const tile = el('button', { type: 'button', class: 'letter-tile sort-tile', 'data-index': i, 'data-letter': g, 'aria-label': 'letter' }, letterEl(g));
    tray.append(tile);
    return tile;
  });

  const select = (tile: HTMLButtonElement | null) => {
    selected?.classList.remove('selected');
    selected = tile;
    tile?.classList.add('selected');
  };

  const drop = (tile: HTMLButtonElement, side: BD) => {
    const i = Number(tile.dataset.index);
    if (placed.has(i)) return;
    select(null);
    if (task.tiles[i] === side) {
      placed.add(i);
      tile.classList.add('placed');
      tile.disabled = true;
      tile.tabIndex = -1;
      tile.setAttribute('aria-hidden', 'true');
      sides![side].append(tile);
      cb.feedback('place');
      if (placed.size === task.tiles.length) cb.solved();
    } else {
      restartAnimation(tile, 'shake');
      restartAnimation(sides![task.tiles[i]], 'glow-side');
      markFor(sides![task.tiles[i]]);
      cb.feedback('drop-fail');
      cb.mistake();
    }
  };

  for (const side of ['b', 'd'] as const) {
    sides![side].addEventListener('click', () => {
      if (selected) drop(selected, side);
    });
  }

  for (const tile of tiles) {
    let start: { x: number; y: number; id: number } | null = null;
    let dragging = false;
    tile.addEventListener('pointerdown', (e) => {
      if (tile.disabled) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      dragging = false;
      try {
        tile.setPointerCapture(e.pointerId);
      } catch {
        /* niet erg */
      }
    });
    tile.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!dragging && Math.hypot(dx, dy) > 12) {
        dragging = true;
        select(null);
        tile.classList.add('dragging');
      }
      if (dragging) {
        tile.style.transform = `translate(${dx}px, ${dy}px) scale(1.1)`;
        for (const side of ['b', 'd'] as const) sides![side].classList.toggle('over', hit(sides![side], e.clientX, e.clientY));
      }
    });
    const end = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const wasDragging = dragging;
      start = null;
      dragging = false;
      tile.classList.remove('dragging');
      tile.style.transform = '';
      for (const side of ['b', 'd'] as const) sides![side].classList.remove('over');
      if (!wasDragging) return; // gewone tik: afgehandeld door 'click'
      const side = (['b', 'd'] as const).find((s) => hit(sides![s], e.clientX, e.clientY));
      if (side) drop(tile, side);
      else {
        // Naast het bed losgelaten: tegel gaat terug, geen fout.
        cb.feedback('drop-fail');
        if (!reducedMotion()) restartAnimation(tile, 'shake');
      }
    };
    tile.addEventListener('pointerup', end);
    tile.addEventListener('pointercancel', end);
    tile.addEventListener('click', () => {
      if (tile.disabled) return;
      cb.feedback('tap');
      select(selected === tile ? null : tile);
    });
  }

  return {
    el: el('div', { class: 'sort-task' }, bed, tray),
    hintTargets: () => {
      const next = tiles.find((t) => !placed.has(Number(t.dataset.index)));
      if (!next) return [];
      return selected === next ? [sides![task.tiles[Number(next.dataset.index)]]] : [next, sides![task.tiles[Number(next.dataset.index)]]];
    },
    destroy: () => listeners.forEach((f) => f()),
  };
}

function hit(target: Element, x: number, y: number): boolean {
  const r = target.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

/** Stap 4: hoor het woord, kies de eerste letter (b of d). Het plaatje en de rest van het woord staan er. */
export function hearInteraction(task: Extract<BdTask, { kind: 'hear' }>, cb: InteractionCallbacks): BdInteraction {
  const word = lookup(task.word)!;
  const gap = el('span', { class: 'gap-slot' });
  const shown = el('div', { class: 'gap-word' }, gap, wordEl(word.graphemes.slice(1), 'rest'));
  let done = false;
  const buttons = task.choices.map((letter) => {
    const b = el('button', { type: 'button', class: 'letter-tile choice-tile', 'data-letter': letter, 'aria-label': 'letter' }, letterEl(letter));
    b.addEventListener('click', () => {
      if (done || b.classList.contains('wrong')) return;
      if (letter === task.answer) {
        done = true;
        b.classList.add('right');
        gap.replaceChildren(letterEl(letter));
        gap.classList.add('filled');
        cb.feedback('place');
        cb.solved();
      } else {
        b.classList.add('wrong');
        flipTo(b, task.answer);
        const right = buttons.find((x) => x.dataset.letter === task.answer);
        if (right) markFor(right);
        cb.feedback('drop-fail');
        cb.mistake();
      }
    });
    return b;
  });
  return {
    el: el('div', { class: 'hear-task' }, pictureEl(word.picture!, 'task-picture'), shown, el('div', { class: 'choice-row' }, ...buttons)),
    hintTargets: () => (done ? [] : buttons.filter((b) => b.dataset.letter === task.answer)),
  };
}

/** Stap 5: zie het plaatje, kies het woord. Wordt niet voorgelezen vóór het antwoord. */
export function readInteraction(task: Extract<BdTask, { kind: 'read' }>, cb: InteractionCallbacks): BdInteraction {
  const target = lookup(task.word)!;
  let done = false;
  const buttons = task.choices.map((w) => {
    const b = el('button', { type: 'button', class: `word-choice form-${task.form}`, 'data-choice': w, 'aria-label': 'woord' }, wordEl(lookup(w)!.graphemes, '', task.form));
    b.addEventListener('click', () => {
      if (done || b.classList.contains('wrong')) return;
      if (w === task.answer) {
        done = true;
        b.classList.add('right');
        cb.feedback('place');
        cb.solved();
      } else {
        b.classList.add('wrong');
        const first = b.querySelector('.glyph');
        if (first) flipTo(first as unknown as HTMLElement, task.answer[0] as BD);
        const right = buttons.find((x) => x.dataset.choice === task.answer);
        if (right) markFor(right);
        cb.feedback('drop-fail');
        cb.mistake();
      }
    });
    return b;
  });
  return {
    el: el('div', { class: 'read-task' }, pictureEl(target.picture!, 'task-picture'), el('div', { class: 'choice-row words' }, ...buttons)),
    hintTargets: () => (done ? [] : buttons.filter((b) => b.dataset.choice === task.answer)),
  };
}

/**
 * Feedback bij een b/d-fout: de gekozen letter klapt om naar de goede kant (spiegelt),
 * zodat het kind ziet dat het bolletje aan de andere kant hoort.
 */
function flipTo(node: Element, _right: BD): void {
  if (reducedMotion()) return;
  restartAnimation(node, 'flip-hint');
}
