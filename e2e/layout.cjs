// Indeling op iPad-formaten: alle tegels, bedkanten en keuzes van elke stap in beeld zonder
// scrollen, ook liggend met de Safari-balk. Vereist een draaiende `npm run preview:pages`.
const h = require('./helpers.cjs');
const { sleep, tap } = h;

const SIZES = [
  ['iPad mini staand', { width: 744, height: 1133 }],
  ['iPad mini liggend', { width: 1133, height: 744 }],
  ['iPad mini liggend + Safari-balk', { width: 1133, height: 680 }],
  ['iPad liggend', { width: 1024, height: 700 }],
  ['iPad 10,9" staand', { width: 820, height: 1180 }],
];

/** Alles wat aangetikt moet kunnen worden in de huidige opdracht, en of het helemaal in beeld is. */
const outOfView = (page) =>
  page.evaluate(() => {
    const sel = '.hunt-grid .letter-tile, .sort-tray .sort-tile, .bed-side, .choice-tile, .word-choice, .signal-card, .quit-button, .trace-svg';
    return [...document.querySelectorAll(sel)]
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.top < 0 || r.left < 0 || r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5).length;
  });

async function atStep(page, step) {
  await page.evaluate((s) => {
    const d = JSON.parse(localStorage.getItem('taalwereld:v1') || 'null') ?? { app: 'taalwereld', schemaVersion: 1, progress: {}, settings: {}, updatedAt: 'x' };
    d.settings = { ...d.settings, seenDemos: ['hunt-d', 'hunt-b', 'sort', 'hear', 'read', 'trace'], dailyRound: false };
    d.progress = { ...d.progress, bd: { step: s, recent: [], inStep: 0, anchorHold: 0, errorsInRow: 0, report: [], step2From: '2000-01-01' } };
    localStorage.setItem('taalwereld:v1', JSON.stringify(d));
  }, step);
  await page.reload();
  await tap(page, '.play-button');
  await tap(page, '.map-spot');
  await page.waitForSelector('.bed-round');
  await sleep(600);
}

(async () => {
  const r = h.reporter();
  let n = 0;
  for (const [name, viewport] of SIZES) {
    const { browser, page, errors } = await h.launch(viewport);
    try {
      await page.goto(h.APP_URL);
      const bad = [];
      for (const step of [1, 3, 4, 5]) {
        await atStep(page, step);
        const out = await outOfView(page);
        if (out) bad.push(`stap ${step}: ${out} buiten beeld`);
        await page.screenshot({ path: `${h.SP}/layout-${viewport.width}x${viewport.height}-stap${step}.png` });
        if (step === 1) {
          // Doorspelen tot het overtrekken aan het eind van de ronde.
          await h.huntUntilTrace(page);
          await sleep(400);
          const outTrace = await outOfView(page);
          if (outTrace) bad.push(`overtrekken: ${outTrace} buiten beeld`);
          await page.screenshot({ path: `${h.SP}/layout-${viewport.width}x${viewport.height}-trace.png` });
        }
      }
      r.step(++n, `${name} (${viewport.width}×${viewport.height}): alles in beeld ${bad.length ? `— ${bad.join(', ')}` : ''}`, !bad.length && !errors.length);
    } catch (e) {
      r.step(++n, `${name}: ${e.message}`, false);
    } finally {
      await browser.close();
    }
  }
  r.print();
})();
