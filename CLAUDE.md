# TaalWereld

Nederlandstalige taal-/lees-PWA voor een kind van 6 jaar in groep 3, op iPad en iPad mini, in de
lijn van de leesmethode Lijn 3. Eerste doel: b en d uit elkaar houden. Zusje van RekenWereld
(zelfde stack en werkwijze).

## Sessiestart
Lees eerst `WORKLIST.md`. Houd `HANDOFF.md` actueel aan het eind van lange sessies.
Plan, didactiek, bronnen en fasen: `IMPLEMENTATION_PLAN.md`.

## Stack
- TypeScript 5.9 (strict), Vite 8, Node 22 (`.nvmrc`)
- HTML/CSS/SVG (geen canvas nodig), lettertype Andika meegeleverd (`src/assets/fonts`, OFL)
- PWA via vite-plugin-pwa (Workbox `generateSW`)
- Opslag: `localStorage` (voortgang) en IndexedDB (klank-opnames), alleen op het apparaat
- Tests: Vitest (unit), Playwright-scripts in `e2e/` (lokaal)
- Hosting: GitHub Pages via `.github/workflows/deploy.yml` (push naar `main`)

## Commando's

```bash
npm ci && npm run dev        # http://localhost:5173/
npm run preview:pages        # productiebuild op http://localhost:4173/TaalWereld/
npm test                     # unit-tests
npm run check                # lint + typecheck + tests + build, zoals CI
node e2e/start.cjs           # e2e (met preview:pages in een andere terminal); ook bed.cjs, studio.cjs, layout.cjs, trace.cjs
```

## Git
- Werkbranch tot de ouder iets anders zegt; `main` = live voor het kind, alleen met toestemming.
- Elke push naar `main` publiceert naar GitHub Pages: draai vooraf `npm run check` en de e2e.

## Review (verplicht)
- De reviewer-agent (`.claude/agents/reviewer.md`) keurt **elk plan** en **elke commit** goed.
- Commit: eerst `git add`, `npm run check` en de e2e-tests; dan de reviewer met het geplande
  commitbericht en de e2e-uitkomsten. Bij `AFGEKEURD`: oplossen en opnieuw laten reviewen.
- Na goedkeuring de trailer `Reviewed-by: reviewer-agent`. De commit-msg-hook
  (`.githooks/commit-msg`) weigert commits zonder die regel; aanzetten per clone:
  `git config core.hooksPath .githooks`.

## Conventies
- Code-identifiers in het Engels; teksten voor het kind, comments en documentatie in het Nederlands.
- Lagen: `lang` (klanken, curriculum, woorden, opdrachten) → `state` (pure regels) →
  `presentation` (DOM/SVG). `src/lang` en `src/state` puur en volledig unit-getest.
- Curriculum (Lijn 3 per editie/thema) alleen in `src/lang/curriculum.ts`; woorden en plaatjes
  in `src/lang/lexicon.ts`; adaptieve drempels alleen in `ADAPTIVE_RULES`.
- **Klanken, geen letternamen.** Gesproken teksten bevatten nooit een losse letter
  (`speakable()` in `presentation/texts.ts`, unit-test). Losse klanken alleen uit opnames.
- **Spelen zonder lezen** voor de bediening; de inhoud is lezen, maar alleen met letters die de
  klas al heeft gehad. Leesopdrachten nooit voorlezen vóór het antwoord.
- b, d en p altijd als eigen SVG-letter (`presentation/letters.ts`, vanaf fase 2a), ook in woorden.
- Knoppen en sleepdoelen minimaal 88×88 CSS-px; slepen altijd met tik-alternatief;
  `reducedMotion()` respecteren. Geen tijdsdruk, geen strafpunten, altijd minstens één ster.
- Mascotte (bever) altijd via `mascot()`/`setPose()` (SVG), niet via emoji.
- Opslag: alleen sleutels met prefix `taalwereld:` en IndexedDB `taalwereld`; nooit
  `localStorage.clear()` (RekenWereld staat op dezelfde origin). Schema wijzigen =
  `SCHEMA_VERSION` ophogen + migratie in `src/storage/`.
- Nooit hardgecodeerde paden naar `/TaalWereld/`; enige uitzondering de thuisknop naar de
  portal (`presentation/portal.ts`).
- Geen externe netwerkverzoeken (geen CDN, fonts, analytics).
- Publieke repo: geen persoonsgegevens, stem of naam van het kind of de ouder.
- Geen materiaal van Malmberg/Lijn 3 overnemen (personages, plaatjes, kernwoorden, verhalen).

## Debuggen
- Opgeslagen voortgang: `localStorage.getItem('taalwereld:v1')` in de console.
- Service worker is in `npm run dev` uit; offline testen met `npm run preview:pages`.
- iPad: Safari Web Inspector via een Mac.
