// Fase 2a: opnamestudio in het oudergedeelte, met de nep-microfoon van Chromium (een pieptoon).
// Opname → schoongemaakt als WAV in IndexedDB `taalwereld` → het bed speelt de opname i.p.v.
// het kernwoord. Vereist een draaiende `npm run preview:pages`.
const h = require('./helpers.cjs');
const { sleep, tap } = h;

(async () => {
  const r = h.reporter();
  const { browser, ctx, page, errors, foreign } = await h.launch(undefined, { permissions: ['microphone'] }, {
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    await page.goto(h.APP_URL);
    await page.waitForSelector('.play-button');
    await tap(page, '.play-button'); // eerste aanraking: geluid aan
    await page.waitForSelector('.map-spot');
    await tap(page, '.map-back');
    // Houd bij welke microfoon-streams er zijn, om te zien dat ze echt stoppen.
    await page.evaluate(() => {
      window.__streams = [];
      const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (c) => {
        const s = await gum(c);
        window.__streams.push(s);
        return s;
      };
    });
    await h.openParents(page);
    // Opname starten en dan het oudergedeelte verlaten: de microfoon moet uit.
    await page.locator('.klank-row[data-klank="b"]').getByText('⏺ Opnemen').click();
    await page.waitForFunction(() => window.__streams.length === 1);
    await tap(page, '.parent-header .text-button');
    await page.waitForSelector('.play-button');
    await sleep(200);
    const micOff = await page.evaluate(() => window.__streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended')));
    r.step(1, 'Opname gestart en op Klaar getikt: microfoon meteen uit', micOff);
    await h.openParents(page);
    const rows = await page.locator('.klank-row').count();
    const noB = await page.evaluate(() => document.querySelector('.klank-row[data-klank="b"] .chip')?.textContent);
    r.step(2, `Na afbreken niets bewaard voor b (${noB}); opnamestudio met ${rows} klanken en uitspraaktips`, rows === 3 && noB === 'nog niet');

    const row = page.locator('.klank-row[data-klank="d"]');
    await row.getByText('⏺ Opnemen').click();
    await sleep(1200);
    await row.getByText('⏹ Stop').click();
    await page.waitForFunction(() => document.querySelector('.klank-row[data-klank="d"] .chip')?.textContent === 'opgenomen', null, { timeout: 8000 });
    const stored = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const req = indexedDB.open('taalwereld');
          req.onsuccess = () => {
            const get = req.result.transaction('klanken').objectStore('klanken').get('d');
            get.onsuccess = () => resolve(get.result ? { mime: get.result.mime, bytes: get.result.data.byteLength } : null);
          };
        }),
    );
    r.step(3, `Opname /d/ bewaard in IndexedDB taalwereld (${stored?.mime}, ${stored?.bytes} bytes)`, stored?.mime === 'audio/wav' && stored.bytes > 1000);
    await page.screenshot({ path: `${h.SP}/studio-1.png` });

    // Het bed speelt nu de opname (Web Audio-buffer) en zegt het kernwoord niet.
    await page.evaluate(() => {
      window.__spoken = [];
      window.__buffers = 0;
      const orig = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = (u) => { window.__spoken.push(u.text); orig(u); };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...a) { window.__buffers++; return start.apply(this, a); };
    });
    await tap(page, '.parent-header .text-button');
    await tap(page, '.play-button');
    await tap(page, '.map-spot');
    await page.waitForSelector('.signal-card');
    await sleep(800);
    const { spoken, buffers } = await page.evaluate(() => ({ spoken: window.__spoken, buffers: window.__buffers }));
    r.step(4, `Met opname: de opname klinkt (${buffers}× afgespeeld) en het kernwoord niet (${JSON.stringify(spoken)})`, buffers >= 1 && !spoken.includes('doos'));
    const keys = await page.evaluate(() => Object.keys(localStorage));
    r.step(5, 'Opname staat niet in localStorage', keys.every((k) => !k.includes('klank')));
    await sleep(200);
    r.step(6, `Geen fouten (${errors.length}) en geen verzoeken naar andere domeinen (${foreign.length})`, !errors.length && !foreign.length);
    if (errors.length) console.log(errors);
  } catch (e) {
    r.step('!', `Onverwachte fout: ${e.message}`, false);
    await page.screenshot({ path: `${h.SP}/studio-error.png` }).catch(() => {});
  } finally {
    await ctx.close();
    await browser.close();
    r.print();
  }
})();
