// Fase 2c: overtrekken aan het eind van een ronde in stap 1–2. Echte vingerbewegingen langs
// de grijze lijnen; antwoorden alleen uit wat het kind ziet (startstip, lijnen, letter).
// Vereist een draaiende `npm run preview:pages`.
const h = require('./helpers.cjs');
const { sleep, tap } = h;

const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('taalwereld:v1') || 'null'));

/** Zet de voortgang klaar en open het bed (zonder dagelijks rondje). */
async function openAt(page, step, seen) {
  await page.evaluate(
    ([s, seenDemos]) => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('taalwereld:')) localStorage.removeItem(k);
      localStorage.setItem(
        'taalwereld:v1',
        JSON.stringify({
          app: 'taalwereld',
          schemaVersion: 1,
          progress: { bd: { step: s, recent: [], inStep: 0, anchorHold: 0, errorsInRow: 0, report: [], step2From: '2000-01-01' } },
          settings: { seenDemos, dailyRound: false },
          updatedAt: 'x',
        }),
      );
    },
    [step, seen],
  );
  await page.reload();
  await tap(page, '.play-button');
  await tap(page, '.map-spot');
  await page.waitForSelector('.bed-round');
}

const { strokePoints, swipe, huntUntilTrace } = h;

const inkLength = (page) => page.evaluate(() => [...document.querySelectorAll('.trace-ink')].map((p) => (p.getAttribute('d') || '').length));

(async () => {
  const r = h.reporter();
  const { browser, page, errors, foreign } = await h.launch();
  try {
    await page.goto(h.APP_URL);

    // Stap 1: de ronde sluit af met overtrekken van de d, eerst voorgedaan.
    await openAt(page, 1, ['hunt-d']);
    const reached = await huntUntilTrace(page);
    const watching = await page.evaluate(() => document.querySelector('.task-area').classList.contains('watching'));
    const letter = await page.evaluate(() => (document.querySelector('.trace-svg').getAttribute('class').match(/trace-(\w)$/) || [])[1]);
    const dots = await page.evaluate(() => [document.querySelectorAll('.dot').length, document.querySelectorAll('.dot.done').length]);
    await page.screenshot({ path: `${h.SP}/trace-1-demo.png` });
    // Nummers staan niet op de lijnen (anders is de startstip/lijn niet goed te zien).
    const labelsFree = await page.evaluate(() => {
      const guides = [...document.querySelectorAll('.trace-guide')];
      return [...document.querySelectorAll('.trace-number')].every((t) => {
        const r = t.getBoundingClientRect();
        const c = new DOMPoint(r.x + r.width / 2, r.y + r.height / 2).matrixTransform(document.querySelector('.trace-svg').getScreenCTM().inverse());
        return guides.every((g) => !g.isPointInStroke(c));
      });
    });
    r.step(1, `Na 6 zoekopdrachten: overtrekken van de ${letter}, eerst voorgedaan (${watching}); 6 stippen, alle 6 klaar (${dots})`, reached && letter === 'd' && watching && dots[0] === 6 && dots[1] === 6);
    await page.waitForFunction(() => !document.querySelector('.task-area').classList.contains('watching'), null, { timeout: 15000 });
    const afterDemo = await inkLength(page);
    r.step(2, `Na het voordoen is de letter weer leeg; nummers staan naast de lijnen (${labelsFree})`, afterDemo.every((n) => n === 0) && labelsFree);

    // Verkeerd: bij de d eerst de stok (lijn 2) of de buik verkeerd om → er kleurt niets, het telt
    // niet als fout, maar de hand wijst meteen de startstip aan.
    const bowl = await strokePoints(page, 0);
    const stick = await strokePoints(page, 1);
    await swipe(page, stick);
    const handAfterWrong = await page.evaluate(() => !!document.querySelector('.float-hand.show') && !!document.querySelector('.trace-start-target[data-pointed]'));
    await swipe(page, [...bowl].reverse());
    const afterWrong = await inkLength(page);
    const st = await saved(page);
    r.step(3, `Eerst de stok, of de buik verkeerd om: er kleurt niets en het telt niet als fout; de hand wijst meteen de startstip aan (${handAfterWrong})`,
      afterWrong.every((n) => n === 0) && st.progress.bd.report.every(Boolean) && handAfterWrong);

    // Goed: buik tegen de klok in vanaf de startstip, dan de stok van boven naar beneden.
    await swipe(page, bowl);
    const half = await inkLength(page);
    await swipe(page, stick);
    await page.screenshot({ path: `${h.SP}/trace-2-done.png` });
    await page.waitForSelector('.result', { timeout: 5000 });
    const data = await saved(page);
    r.step(4, `Goed overgetrokken (buik ${half[0] > 0 ? 'gekleurd' : 'niet gekleurd'}) → eindscherm; overtrekken telde niet mee (${data.progress.bd.inStep} opdrachten in de stap)`, half[0] > 0 && data.progress.bd.inStep === 6);
    r.step(5, 'Voorbeeld overtrekken is onthouden', data.settings.seenDemos.includes('trace'));

    // Stap 2 (b), geen voorbeeld meer; drie keer loslaten zonder af te maken → de bever helpt.
    await tap(page, '.result .play-button');
    await openAt(page, 2, ['hunt-b', 'trace']);
    await huntUntilTrace(page);
    const watching2 = await page.evaluate(() => document.querySelector('.task-area').classList.contains('watching'));
    const bStick = await strokePoints(page, 0);
    const bBowl = await strokePoints(page, 1);
    for (let k = 0; k < 3; k++) await swipe(page, bStick.slice(0, 4));
    await page.waitForFunction(() => (document.querySelectorAll('.trace-ink')[0].getAttribute('d') || '').length > 100, null, { timeout: 5000 });
    await sleep(1500); // de bever tekent de stok helemaal af
    r.step(6, `Stap 2: overtrekken van de b zonder voorbeeld (${!watching2}); na 3 keer loslaten tekent de bever de stok`, !watching2);
    await swipe(page, bBowl);
    await page.waitForSelector('.result', { timeout: 5000 });
    r.step(7, 'Daarna de buik met de klok mee → klaar');

    // d opnieuw: 3× eerst de stok (de meest gemaakte fout) → de bever tekent het bolletje voor.
    await tap(page, '.result .play-button');
    await openAt(page, 1, ['hunt-d', 'trace']);
    await huntUntilTrace(page);
    const dStick = await strokePoints(page, 1);
    for (let k = 0; k < 3; k++) await swipe(page, dStick);
    await page.waitForFunction(() => (document.querySelectorAll('.trace-ink')[0].getAttribute('d') || '').length > 100, null, { timeout: 5000 });
    const pose = await page.evaluate(() => document.querySelector('.round-beaver').getAttribute('class'));
    await sleep(1500);
    await swipe(page, dStick);
    await page.waitForSelector('.result', { timeout: 5000 });
    r.step('7b', `d: 3× eerst de stok → de bever wijst (${/pose-point/.test(pose)}) en tekent het bolletje; daarna de stok → klaar`, /pose-point/.test(pose));

    // Tweede vinger (handpalm) die loslaat, breekt de veeg niet af.
    await openAt(page, 1, ['hunt-d', 'trace']);
    await huntUntilTrace(page);
    const dBowl = await strokePoints(page, 0);
    const twoFingers = await page.evaluate(async (pts) => {
      const svg = document.querySelector('.trace-svg');
      const ev = (type, id, [x, y]) => svg.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, isPrimary: id === 1 }));
      ev('pointerdown', 1, pts[0]);
      for (const p of pts.slice(0, 20)) ev('pointermove', 1, p);
      ev('pointerdown', 2, [10, 10]);
      ev('pointerup', 2, [10, 10]); // handpalm laat los
      for (const p of pts.slice(20)) ev('pointermove', 1, p);
      ev('pointerup', 1, pts[pts.length - 1]);
      await new Promise((res) => setTimeout(res, 100));
      return (document.querySelectorAll('.trace-ink')[0].getAttribute('d') || '').length > 100 && !!document.querySelectorAll('.trace-ink')[0];
    }, dBowl);
    r.step('7c', 'Een tweede vinger (handpalm) die loslaat, breekt het overtrekken niet af', twoFingers);

    await sleep(200);
    r.step(8, `Geen fouten (${errors.length}) en geen verzoeken naar andere domeinen (${foreign.length})`, !errors.length && !foreign.length);
    if (errors.length) console.log(errors);
  } catch (e) {
    r.step('!', `Onverwachte fout: ${e.message}`, false);
    await page.screenshot({ path: `${h.SP}/trace-error.png` }).catch(() => {});
  } finally {
    await browser.close();
    r.print();
  }
})();
