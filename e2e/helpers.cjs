// Gedeelde hulpfuncties voor de browsertests. Ze lezen nooit uitlegtekst: antwoorden
// komen alleen uit wat het kind ziet (letters, plaatjes) of uit de wijzende hand.
const path = require('node:path');
const fs = require('node:fs');

const { chromium } = require(process.env.PW || 'playwright');
const APP_URL = process.env.BASE_URL || 'http://localhost:4173/TaalWereld/';
const SP = process.env.SP || path.join(__dirname, 'output');
fs.mkdirSync(SP, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function reporter() {
  const log = [];
  return {
    step(n, msg, ok = true) {
      log.push(`${ok ? '✅' : '❌'} ${n}. ${msg}`);
      if (!ok) process.exitCode = 1;
    },
    print() {
      console.log(log.join('\n'));
    },
  };
}

const tap = (page, selector) => page.locator(selector).first().tap({ force: true });

/** Open de app op iPad-formaat met touch; verzamelt fouten en verzoeken naar andere domeinen. */
async function launch(viewport = { width: 744, height: 1133 }, extra = {}, launchOptions = {}) {
  const browser = await chromium.launch(launchOptions);
  const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 1, ...extra });
  const page = await ctx.newPage();
  const errors = [];
  const foreign = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (!r.url().startsWith(new URL(APP_URL).origin)) foreign.push(r.url());
  });
  return { browser, ctx, page, errors, foreign };
}

/** Door de ouderpoort: 2 s ingedrukt houden en de keersom uitrekenen (staat in de vraag). */
async function openParents(page) {
  await tap(page, '.parent-entry');
  const hold = page.locator('.gate-hold');
  const box = await hold.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await sleep(2200);
  await page.mouse.up();
  const q = await page.locator('.gate-question').textContent();
  const [, a, b] = q.match(/(\d+) × (\d+)/);
  await tap(page, `.gate-answer[data-value="${Number(a) * Number(b)}"]`);
  await page.waitForSelector('.parent-card');
}

/**
 * Nagebootste lokale Nederlandse stem (de testbrowser heeft er geen). Alles wat de app
 * uitspreekt komt in `window.__spoken`; zo is "wat wordt wanneer gezegd" echt te testen.
 */
async function fakeDutchVoice(ctx) {
  await ctx.addInitScript(() => {
    window.__spoken = [];
    const voice = { name: 'Test (nl)', lang: 'nl-NL', voiceURI: 'test-nl', localService: true, default: true };
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [voice],
        speak: (u) => window.__spoken.push(u.text),
        cancel: () => {},
        addEventListener: () => {},
        speaking: false,
        pending: false,
      },
    });
  });
}

/** ▶ op het startscherm en naar de kaart; opent het dagelijkse rondje het bed, dan via 🏠 terug. */
async function toMap(page) {
  await tap(page, '.play-button');
  await page.waitForSelector('.bed-round, .map-spot');
  if (await page.locator('.bed-round').count()) await tap(page, '.quit-button');
  await page.waitForSelector('.map-spot');
}

/** Schermpunten van overtreklijn `i` (uit de grijze hulplijn, via de SVG-transform). */
const strokePoints = (page, i) =>
  page.evaluate((idx) => {
    const svg = document.querySelector('.trace-svg');
    const m = svg.getScreenCTM();
    const d = svg.querySelectorAll('.trace-guide')[idx].getAttribute('d');
    return [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => {
      const p = new DOMPoint(Number(x), Number(y)).matrixTransform(m);
      return [p.x, p.y];
    });
  }, i);

/** Eén vingerbeweging langs de punten. */
async function swipe(page, pts) {
  await page.mouse.move(pts[0][0], pts[0][1]);
  await page.mouse.down();
  for (const [x, y] of pts) await page.mouse.move(x, y, { steps: 2 });
  await page.mouse.up();
  await sleep(150);
}

/** Los de zoekopdrachten op (letter = de kant van het bed die oplicht) tot het overtrekken begint. */
async function huntUntilTrace(page) {
  for (let i = 0; i < 200; i++) {
    await sleep(150);
    const kind = await page.evaluate(() => document.querySelector('.bed-round')?.dataset.kind);
    const solved = await page.evaluate(() => document.querySelector('.bed-round')?.classList.contains('solved'));
    if (kind === 'trace' && !solved) return true;
    if (kind !== 'hunt' || solved) continue;
    const target = await page.evaluate(() => (document.querySelector('.anchor-area .bed').className.match(/focus-(\w)/) || [])[1]);
    const n = await page.locator(`.hunt-grid .letter-tile[data-letter="${target}"]:not(.found)`).count();
    for (let k = 0; k < n; k++) await tap(page, `.hunt-grid .letter-tile[data-letter="${target}"]:not(.found)`);
    await page.waitForFunction(() => document.querySelector('.bed-round')?.classList.contains('solved'), null, { timeout: 3000 });
  }
  return false;
}

/** Overtrek de letter zoals het kind: wacht het voordoen af, dan elke lijn in volgorde. */
async function traceLetter(page) {
  await page.waitForFunction(() => !document.querySelector('.task-area')?.classList.contains('watching'), null, { timeout: 15000 });
  const n = await page.locator('.trace-guide').count();
  for (let i = 0; i < n; i++) await swipe(page, await strokePoints(page, i));
}

module.exports = { APP_URL, SP, sleep, reporter, tap, launch, openParents, fakeDutchVoice, toMap, strokePoints, swipe, traceLetter, huntUntilTrace };
