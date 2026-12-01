/**
 * De wijzende hand (👆) die naar een knop of tegel beweegt: voor het voordoen en, bij
 * "zelf proberen", na 5 s niets doen. Nooit in gewone b/d-opdrachten (dan verklapt hij het
 * antwoord). `data-pointed` markeert het aangewezen element (ook voor tests).
 */
export interface Hand {
  el: HTMLElement;
  pointAt(target: HTMLElement | null): void;
  hide(): void;
}

export function floatingHand(host: HTMLElement): Hand {
  const hand = document.createElement('div');
  hand.className = 'float-hand';
  hand.setAttribute('aria-hidden', 'true');
  hand.textContent = '👆';
  let pointed: HTMLElement | null = null;
  const clear = () => {
    pointed?.removeAttribute('data-pointed');
    pointed = null;
  };
  return {
    el: hand,
    pointAt(target) {
      clear();
      if (!target) return this.hide();
      pointed = target;
      target.setAttribute('data-pointed', '');
      const t = target.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      hand.style.left = `${t.left - h.left + t.width / 2 - 28}px`;
      hand.style.top = `${t.top - h.top + t.height * 0.55}px`;
      hand.classList.add('show');
    },
    hide() {
      clear();
      hand.classList.remove('show');
    },
  };
}

/** Gewoon wachten (ook bij "Beperk beweging": het voordoen moet te volgen blijven). */
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
