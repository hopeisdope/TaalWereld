// Fase 0: starten, kaart, ouderpoort, wissen — en RekenWereld-data op dezelfde origin
// blijft onaangeroerd. Vereist een draaiende `npm run preview:pages`.
const h = require('./helpers.cjs');
const { sleep, tap } = h;

const RW = JSON.stringify({ schemaVersion: 2, progress: { voetstappen: { stars: 3 } }, updatedAt: 'x' });

(async () => {
  const r = h.reporter();
  const { browser, page, errors, foreign } = await h.launch();
  try {
    // RekenWereld heeft al voortgang op dit domein.
    await page.goto(h.APP_URL);
    await page.evaluate((rw) => {
      localStorage.setItem('rekenwereld:v1', rw);
      localStorage.setItem('rekenwereld:backup', rw);
    }, RW);
    await page.reload();
    await page.waitForSelector('.play-button');
    await page.screenshot({ path: `${h.SP}/start-1.png` });
    const play = await page.locator('.play-button').boundingBox();
    r.step(1, `Startscherm met grote speelknop (${Math.round(play.width)} px) en bever`, play.width >= 88 && (await page.locator('.start-beaver').count()) === 1);

    const font = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.check('40px Andika');
    });
    r.step(2, 'Lettertype Andika is geladen (meegeleverd)', font);

    await tap(page, '.play-button');
    await page.waitForSelector('.map');
    await page.screenshot({ path: `${h.SP}/start-2-map.png` });
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('.map button')].map((b) => b.getBoundingClientRect()).filter((r) => r.width < 88 || r.height < 88).length,
    );
    r.step(3, 'Speelknop → kaart; alle knoppen op de kaart ≥ 88×88 px', small === 0);

    await tap(page, '.map .map-back');
    await page.waitForSelector('.play-button');
    await h.openParents(page);
    await page.screenshot({ path: `${h.SP}/start-3-parents.png` });
    r.step(4, 'Ouderpoort (2 s vasthouden + keersom) → oudergedeelte');

    await page.getByText('Voortgang wissen…').click();
    await page.getByText('Ja, voortgang wissen').click();
    await page.waitForSelector('.play-button');
    const after = await page.evaluate(() => ({
      rw: localStorage.getItem('rekenwereld:v1'),
      rwb: localStorage.getItem('rekenwereld:backup'),
      keys: Object.keys(localStorage),
    }));
    r.step(5, `Wissen laat RekenWereld-voortgang staan (sleutels: ${after.keys.join(', ')})`, after.rw === RW && after.rwb === RW);
    const own = after.keys.filter((k) => !k.startsWith('rekenwereld:'));
    r.step(6, 'Eigen sleutels hebben allemaal het prefix taalwereld:', own.every((k) => k.startsWith('taalwereld:')));

    await sleep(300);
    r.step(7, `Geen fouten (${errors.length}) en geen verzoeken naar andere domeinen (${foreign.length})`, !errors.length && !foreign.length);
  } catch (e) {
    r.step('!', `Onverwachte fout: ${e.message}`, false);
  } finally {
    await browser.close();
    r.print();
  }
})();
