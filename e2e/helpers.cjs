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
async function launch(viewport = { width: 744, height: 1133 }, extra = {}) {
  const browser = await chromium.launch();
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

module.exports = { APP_URL, SP, sleep, reporter, tap, launch, openParents };
