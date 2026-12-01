// Fase 2a: het bed (b/d) spelen zonder tekst te lezen. Het antwoord komt alleen uit wat het
// kind ziet: welke kant van het bed oplicht (stap 1–2), de letter op de tegel (vorm, via
// data-letter) en de bedkanten. Vereist een draaiende `npm run preview:pages`.
const h = require('./helpers.cjs');
const { sleep, tap } = h;

const DAY1 = new Date('2026-11-30T16:00:00');
const DAY2 = new Date('2026-12-01T16:00:00');

const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('taalwereld:v1') || 'null'));
const mode = (page) => page.evaluate(() => document.querySelector('.bed-round')?.dataset.mode ?? null);
const kind = (page) => page.evaluate(() => document.querySelector('.bed-round')?.dataset.kind ?? null);
const handShown = (page) => page.evaluate(() => !!document.querySelector('.float-hand.show') && !!document.querySelector('[data-pointed]'));
const smallButtons = (page) =>
  page.evaluate(() => [...document.querySelectorAll('.bed-round button:not([hidden])')].filter((b) => b.offsetParent && !b.closest('.bed-side')).map((b) => b.getBoundingClientRect()).filter((r) => r.width < 88 || r.height < 88).length);

/** Wacht tot er een nieuwe opdracht klaarstaat, of het eindscherm. */
async function waitTask(page) {
  for (let i = 0; i < 120; i++) {
    if (await page.locator('.result').count()) return 'result';
    const solved = await page.evaluate(() => document.querySelector('.bed-round')?.classList.contains('solved'));
    if ((await mode(page)) && !solved) return mode(page);
    await sleep(100);
  }
  throw new Error('geen opdracht na 12 s');
}

/** Los de opdracht op zoals een kind: alleen uit het beeld. */
async function solve(page, { dragFirst = false } = {}) {
  const k = await kind(page);
  if (k === 'hunt') {
    // Welke letter? De kant van het bed die oplicht (focus-d of focus-b).
    const target = await page.evaluate(() => (document.querySelector('.anchor-area .bed').className.match(/focus-(\w)/) || [])[1]);
    const n = await page.locator(`.hunt-grid .letter-tile[data-letter="${target}"]:not(.found)`).count();
    for (let i = 0; i < n; i++) {
      await tap(page, `.hunt-grid .letter-tile[data-letter="${target}"]:not(.found)`);
      await sleep(120);
    }
  } else if (k === 'sort') {
    let first = dragFirst;
    for (let i = 0; i < 6; i++) {
      const tile = page.locator('.sort-tray .sort-tile').first();
      if (!(await tile.count())) break;
      const letter = await tile.getAttribute('data-letter');
      if (first) {
        await drag(page, tile, page.locator(`.bed-side[data-side="${letter}"]`));
        first = false;
      } else {
        await tile.tap({ force: true });
        await sleep(80);
        await tap(page, `.bed-side[data-side="${letter}"]`);
      }
      await sleep(150);
    }
  } else if (k === 'hear') {
    // Luisteren: het woord klinkt en het plaatje staat erbij; de test weet welk woord het is
    // via het plaatje (data-picture = het woord), zoals het kind het hoort.
    const word = await page.evaluate(() => document.querySelector('.hear-task .picture').dataset.picture);
    await tap(page, `.choice-tile[data-letter="${word[0]}"]`);
  } else if (k === 'trace') {
    await h.traceLetter(page);
  } else if (k === 'read') {
    const word = await page.evaluate(() => document.querySelector('.read-task .picture').dataset.picture);
    await tap(page, `.word-choice[data-choice="${word}"]`);
  }
}

async function drag(page, from, to) {
  const a = await from.boundingBox();
  const b = await to.boundingBox();
  const sx = a.x + a.width / 2, sy = a.y + a.height / 2, tx = b.x + b.width / 2, ty = b.y + b.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(sx + ((tx - sx) * i) / 10, sy + ((ty - sy) * i) / 10);
  await page.mouse.up();
}

/** Speel een hele ronde. `onTask(page, i)` mag eerst iets proberen. */
async function playRound(page, tag, onTask) {
  const seen = { watch: 0, try: 0, task: 0, handInTry: false, handInTask: false };
  let i = 0;
  for (;;) {
    const m = await waitTask(page);
    if (m === 'result') break;
    seen[m]++;
    if (m === 'watch') {
      // Voordoen: de hand tikt zelf; het kind kijkt.
      await page.waitForFunction(() => document.querySelector('.bed-round')?.dataset.mode !== 'watch' || document.querySelector('.result'), null, { timeout: 20000 });
      continue;
    }
    if (m === 'try') {
      await sleep(5600);
      seen.handInTry = await handShown(page);
      await page.screenshot({ path: `${h.SP}/${tag}-try.png` });
    }
    // `i` telt alleen de gewone opdrachten (niet voordoen of zelf proberen).
    if (m === 'task' && onTask) await onTask(page, i);
    await solve(page, { dragFirst: tag.includes('sort') && (m === 'try' || i === 0) });
    if (m === 'task') i++;
    await page.waitForFunction(() => document.querySelector('.bed-round')?.classList.contains('solved') || document.querySelector('.result'), null, { timeout: 4000 }).catch(() => {});
  }
  await page.screenshot({ path: `${h.SP}/${tag}-result.png` });
  await tap(page, '.result .play-button');
  await page.waitForSelector('.map-spot');
  return seen;
}

async function openBed(page) {
  await tap(page, '.map-spot');
  await page.waitForSelector('.bed-round');
}

(async () => {
  const r = h.reporter();
  const { browser, ctx, page, errors, foreign } = await h.launch();
  await h.fakeDutchVoice(ctx);
  try {
    await page.clock.setFixedTime(DAY1);
    await page.goto(h.APP_URL);
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('taalwereld:')) localStorage.removeItem(k);
    });
    await page.reload();
    await tap(page, '.play-button');
    await page.waitForSelector('.bed-round, .map-spot');
    const dailyFirst = (await page.locator('.bed-round').count()) === 1;
    await tap(page, '.quit-button');
    await page.waitForSelector('.map-spot');
    await page.screenshot({ path: `${h.SP}/bed-1-map.png` });
    r.step(1, `Eerste ▶ van de dag: meteen het bed (dagelijks rondje: ${dailyFirst}); 🏠 → kaart met het bed dat oplicht`, dailyFirst && (await page.locator('.map-spot.suggested').count()) === 1);

    // Ronde 1 (stap 1, alleen d): voordoen → zelf proberen → 6 opdrachten, één fout.
    await openBed(page);
    const anchorFocus = await page.evaluate(() => document.querySelector('.anchor-area .bed')?.className);
    const signal = await page.evaluate(() => document.querySelector('.signal-card')?.dataset.signal);
    const tiles = await page.evaluate(() => [...document.querySelectorAll('.hunt-grid .letter-tile')].map((t) => t.dataset.letter));
    const said = await page.evaluate(() => window.__spoken);
    r.step(2, `Stap 1: bed in beeld met de d-kant uitgelicht, klanksignaal d (zonder opname klinkt het kernwoord: ${JSON.stringify(said)}), geen b tussen de letters`,
      /focus-d/.test(anchorFocus) && signal === 'd' && said.includes('doos') && said.every((t) => t.length > 1) && !tiles.includes('b') && !tiles.includes('p'));
    r.step(3, `Alle knoppen in de ronde ≥ 88×88 px`, (await smallButtons(page)) === 0);
    let wrongShaken = false;
    let noHandInTask = true;
    let help = null;
    const s1 = await playRound(page, 'bed-r1', async (p, i) => {
      if (i === 1) {
        // Twijfel? Tik op het bed: groot bed met mondjes (b lippen, d tong) en het handen-bed.
        await tap(p, '.anchor-tap');
        await p.waitForSelector('.anchor-pop');
        help = await p.evaluate(() => ({
          mouths: [...document.querySelectorAll('.anchor-pop .mouth-svg')].map((m) => m.getAttribute('class')).join(' '),
          hands: !!document.querySelector('.anchor-pop .hands-svg'),
          focus: document.querySelector('.anchor-pop .bed')?.className,
        }));
        await p.screenshot({ path: `${h.SP}/bed-help.png` });
        await tap(p, '.anchor-pop');
        await p.waitForSelector('.anchor-pop', { state: 'detached' });
      }
      if (i === 0) {
        await tap(p, '.hunt-grid .letter-tile:not([data-letter="d"])');
        await sleep(300);
        wrongShaken = (await p.locator('.hunt-grid .letter-tile.wrong').count()) === 1;
        await sleep(6000);
        noHandInTask = !(await handShown(p));
        await p.screenshot({ path: `${h.SP}/bed-r1-mistake.png` });
      }
    });
    r.step(4, `Voordoen (${s1.watch}) en zelf proberen (${s1.try}) eerst; hand bij zelf proberen na 5 s: ${s1.handInTry}`, s1.watch === 1 && s1.try === 1 && s1.handInTry);
    r.step(5, 'Fout tikken: tegel grijs en schudt; ook na 6 s geen hand die het antwoord verklapt', wrongShaken && noHandInTask);
    r.step('5b', `Stap 1, tik op het bed: hulp met alleen de d (bed ${help?.focus}, mondje: ${help?.mouths}, handen-bed: ${help?.hands})`,
      !!help && /focus-d/.test(help.focus) && /mouth-d/.test(help.mouths) && !/mouth-b/.test(help.mouths) && !help.hands);
    let data = await saved(page);
    r.step(6, `Na ronde 1: 6 opdrachten geteld (${data.progress.bd.inStep}), 1 fout in het rapport, 1 bouwsteen`, data.progress.bd.inStep === 6 && data.progress.bd.report.filter((x) => !x).length === 1 && data.progress.bricks === 1);

    // Ronde 2: geen voorbeeld meer; na 10 opdrachten (9 goed) is stap 1 gehaald.
    await openBed(page);
    const s2 = await playRound(page, 'bed-r2');
    data = await saved(page);
    r.step(7, `Ronde 2 zonder voorbeeld (${s2.watch + s2.try}); stap 1 gehaald → stap ${data.progress.bd.step}, b pas vanaf ${data.progress.bd.step2From}`, s2.watch + s2.try === 0 && data.progress.bd.step === 2 && data.progress.bd.step2From === '2026-12-01');

    // Zelfde dag: nog steeds alleen d.
    await openBed(page);
    const sameDay = await page.evaluate(() => document.querySelector('.signal-card')?.dataset.signal);
    r.step(8, 'Zelfde dag: nog steeds alleen de d (één letter per dag)', sameDay === 'd');
    await tap(page, '.quit-button');
    await page.waitForSelector('.map-spot');

    // Volgende dag: ▶ gaat meteen naar het bed (dagelijks rondje): stap 2, alleen b, met eigen voorbeeld.
    await tap(page, '.map-back');
    await page.waitForSelector('.play-button');
    await page.clock.setFixedTime(DAY2);
    await tap(page, '.play-button');
    await page.waitForSelector('.bed-round, .map-spot');
    const dailyDay2 = (await page.locator('.bed-round').count()) === 1;
    const b = await page.evaluate(() => ({
      signal: document.querySelector('.signal-card')?.dataset.signal,
      focus: document.querySelector('.anchor-area .bed')?.className,
      mode: document.querySelector('.bed-round')?.dataset.mode,
    }));
    await page.screenshot({ path: `${h.SP}/bed-2-b.png` });
    r.step(9, `Dag 2: ▶ meteen naar het bed (${dailyDay2}); stap 2 (b), b-kant uitgelicht, nieuw voorbeeld (${b.mode})`, dailyDay2 && b.signal === 'b' && /focus-b/.test(b.focus) && b.mode === 'watch');
    const tilesB = await page.evaluate(() => [...document.querySelectorAll('.hunt-grid .letter-tile')].map((t) => t.dataset.letter));
    r.step(10, 'Stap 2: nooit een d in beeld', !tilesB.includes('d'));
    await playRound(page, 'bed-r3');
    // Het rondje van vandaag is gedaan: ▶ gaat nu naar de kaart.
    await tap(page, '.map-back');
    await tap(page, '.play-button');
    await page.waitForSelector('.bed-round, .map-spot');
    const mapAfterDaily = (await page.locator('.map-spot').count()) === 1;
    await openBed(page);
    await playRound(page, 'bed-r4');
    data = await saved(page);
    r.step(11, `Na het rondje van vandaag gaat ▶ naar de kaart (${mapAfterDaily}); stap 2 gehaald → stap ${data.progress.bd.step}`, mapAfterDaily && data.progress.bd.step === 3);

    // Stap 3: sorteren naar het bed, met echt slepen, tikken en één verkeerde kant.
    await openBed(page);
    let wrongSide = false;
    let sortHelp = false;
    const s5 = await playRound(page, 'bed-r5-sort', async (p, i) => {
      if (i === 0) {
        await tap(p, '.anchor-button');
        await p.waitForSelector('.anchor-pop');
        sortHelp = await p.evaluate(() => document.querySelectorAll('.anchor-pop .mouth-svg').length === 2 && !!document.querySelector('.anchor-pop .hands-svg'));
        await tap(p, '.anchor-pop');
        await p.waitForSelector('.anchor-pop', { state: 'detached' });
        const tile = p.locator('.sort-tray .sort-tile').first();
        const letter = await tile.getAttribute('data-letter');
        const other = letter === 'b' ? 'd' : 'b';
        await tile.tap({ force: true });
        await tap(p, `.bed-side[data-side="${other}"]`);
        await sleep(200);
        wrongSide = (await p.locator(`.bed-side[data-side="${letter}"].glow-side`).count()) === 1 && (await p.locator('.sort-tray .sort-tile').count()) > 0;
      }
    });
    data = await saved(page);
    const fourInBed = data.progress.bd.inStep === 6;
    r.step(12, `Stap 3: voordoen (${s5.watch}), slepen + tikken werkt, verkeerde kant licht de goede kant op; 🛏️ geeft de volledige hulp (${sortHelp})`, s5.watch === 1 && wrongSide && fourInBed && sortHelp);
    await page.screenshot({ path: `${h.SP}/bed-3-map.png` });
    r.step(13, `Bouwstenen op de kaart: ${await page.locator('.brick-pile .brick').count()}`, (await page.locator('.brick-pile .brick').count()) === 5);

    // Herladen: voortgang blijft.
    await page.reload();
    const after = await saved(page);
    r.step(14, 'Na herladen: stap en bouwstenen bewaard', after.progress.bd.step === 3 && after.progress.bricks === 5);

    // Ouder zet editie 1, thema 1 (nog geen b): dan alleen stap 1.
    await h.openParents(page);
    await page.screenshot({ path: `${h.SP}/bed-4-parents.png`, fullPage: true });
    await page.selectOption('select[aria-label="Editie"]', 'e1');
    await page.selectOption('select[aria-label="Thema"]', '1');
    await tap(page, '.parent-header .text-button');
    await tap(page, '.play-button');
    await openBed(page);
    const capped = await page.evaluate(() => document.querySelector('.bed-round')?.className);
    r.step(15, 'Thema zonder b (editie 1, thema 1): het bed speelt alleen stap 1', /step-1/.test(capped));
    await tap(page, '.quit-button');

    // Stap 4 en 5: voortgang klaarzetten (zoals na het halen van stap 3), editie terug op veilig.
    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('taalwereld:v1'));
      d.settings.curriculum = { edition: 'veilig', theme: 3 };
      d.progress.bd = { ...d.progress.bd, step: 4, recent: [], inStep: 0 };
      localStorage.setItem('taalwereld:v1', JSON.stringify(d));
    });
    await page.reload();
    await tap(page, '.play-button');
    await openBed(page);
    let hearOk = false;
    let anchorBack = null;
    let pulse = false;
    let flipped = false;
    let spokenEarly = false;
    const s6 = await playRound(page, 'bed-r6-hear', async (p, i) => {
      if (i === 0) {
        const v = await p.evaluate(() => ({
          anchorFixed: !!document.querySelector('.anchor-area .bed'),
          button: !document.querySelector('.anchor-button').hidden,
          choices: [...document.querySelectorAll('.choice-tile')].map((b) => b.dataset.letter).sort().join(''),
          gap: !!document.querySelector('.gap-slot'),
        }));
        hearOk = !v.anchorFixed && v.button && v.choices === 'bd' && v.gap;
        await sleep(8500);
        pulse = (await p.locator('.anchor-button.pulse').count()) === 1;
        const word = await p.evaluate(() => document.querySelector('.hear-task .picture').dataset.picture);
        await tap(p, `.choice-tile:not([data-letter="${word[0]}"])`);
        await sleep(150);
        flipped = (await p.locator('.choice-tile.wrong.flip-hint').count()) === 1;
        await p.screenshot({ path: `${h.SP}/bed-r6-hear.png` });
      }
      if (i === 1) {
        // Tweede fout op rij (eerste poging): daarna staat het bed weer vast in beeld.
        const word = await p.evaluate(() => document.querySelector('.hear-task .picture').dataset.picture);
        await tap(p, `.choice-tile:not([data-letter="${word[0]}"])`);
        await sleep(150);
      }
      if (i === 2 || i === 5) {
        const fixed = await p.evaluate(() => !!document.querySelector('.anchor-area .anchor-tap'));
        anchorBack = { ...(anchorBack || {}), [i]: fixed };
      }
    });
    r.step(16, `Stap 4 (hoor en kies): voordoen (${s6.watch}), woord met gat en b/d-keuze, bed via de knop`, s6.watch === 1 && hearOk);
    r.step('16b', `Stap 4: na 2 fouten op rij staat het bed weer vast in beeld (${anchorBack?.[2]}) en na 3 opdrachten weer achter de knop (${anchorBack?.[5] === false})`, anchorBack?.[2] === true && anchorBack?.[5] === false);
    r.step(17, `Stap 4: na 8 s pulseert de 🛏️-knop (${pulse}); foute letter klapt om (${flipped})`, pulse && flipped);
    await tap(page, '.map-spot');
    await page.waitForSelector('.bed-round');
    await waitTask(page);
    await tap(page, '.anchor-button');
    const pop = await page.evaluate(() => !!document.querySelector('.anchor-pop .bed.focus-both') && document.querySelectorAll('.anchor-pop .mouth-svg').length === 2 && !!document.querySelector('.anchor-pop .hands-svg'));
    r.step(18, 'Stap 4: de 🛏️-knop toont het bed met beide mondjes en het handen-bed', pop);
    await tap(page, '.quit-button');

    await page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('taalwereld:v1'));
      d.progress.bd = { ...d.progress.bd, step: 5, recent: [], inStep: 0, anchorHold: 0, errorsInRow: 0 };
      localStorage.setItem('taalwereld:v1', JSON.stringify(d));
    });
    await page.reload();
    await tap(page, '.play-button');
    await openBed(page);
    let pair = false;
    let spokenAfter = false;
    const s7 = await playRound(page, 'bed-r7-read', async (p, i) => {
      if (i === 0) {
        const v = await p.evaluate(() => [...document.querySelectorAll('.word-choice')].map((b) => b.dataset.choice));
        pair = v.length === 2 && v[0].slice(1) === v[1].slice(1) && v[0][0] !== v[1][0];
        // Wacht even; er mag niets van de twee woorden klinken vóór het antwoord.
        await p.evaluate(() => (window.__spoken.length = 0));
        await sleep(1500);
        spokenEarly = await p.evaluate(() => [...document.querySelectorAll('.word-choice')].some((b) => window.__spoken.includes(b.dataset.choice)));
        await p.screenshot({ path: `${h.SP}/bed-r7-read.png` });
        const word = await p.evaluate(() => document.querySelector('.read-task .picture').dataset.picture);
        await tap(p, `.word-choice[data-choice="${word}"]`);
        await sleep(200);
        spokenAfter = await p.evaluate((w) => window.__spoken.includes(w), word);
      }
    });
    r.step(19, `Stap 5 (lezen): voordoen (${s7.watch}), plaatje + minimaal paar (${pair}), niet voorgelezen vóór het antwoord (${!spokenEarly}), wel erna (${spokenAfter})`, s7.watch === 1 && pair && !spokenEarly && spokenAfter);

    await sleep(300);
    r.step(20, `Geen fouten (${errors.length}) en geen verzoeken naar andere domeinen (${foreign.length})`, !errors.length && !foreign.length);
    if (errors.length) console.log(errors);
  } catch (e) {
    r.step('!', `Onverwachte fout: ${e.message}`, false);
    await page.screenshot({ path: `${h.SP}/bed-error.png` }).catch(() => {});
  } finally {
    await browser.close();
    r.print();
  }
})();
