# Worklist

Lees aan het begin van elke sessie; bijwerken wanneer iets klaar is of erbij komt.

## Nu

- [ ] Eerste test met het kind (zie HANDOFF.md: wat observeren)
- [ ] Ouder-check: het handen-bed (duim aan de goede kant, handpalmen naar je toe) en de mondjes
  één keer nakijken (tik in het spel op het bed in stap 3 of op 🛏️)
- [ ] Ouder-check: plaatjes nakijken in het oudergedeelte (vooral `dam`, emoji's op de iPad) en
  `bas` als afleider bij `das` (kent het kind dat woord? hoeft alleen afgewezen te worden)
- [ ] Korte iPad-check na 2a: geluid (opname via Web Audio vs. iPad-stem, stil-schakelaar),
  opnemen in de beginscherm-app, slepen naar het bed, tegels ≥ 88 px op iPad mini

## Volgende

- [ ] Overtrekken van de p (pas als de p als derde tegel meedoet)
- [ ] Fase 3–7 zie `IMPLEMENTATION_PLAN.md` §8
- [ ] Offline-e2e (koude start zonder netwerk, update) als suite in `e2e/`; Pages-URL op iPad
  controleren zodra `main` live mag (fase 0 is alleen lokaal en ad hoc offline gecontroleerd)
- [ ] Opslag: data met een nieuwer schema niet als kapot overschrijven (bij de eerste schemawijziging)
- [ ] Eenmalig door de ouder: GitHub *Settings → Pages → Source = GitHub Actions*
- [ ] `e2e/*.cjs` in CI draaien (Playwright als devDependency) — zelfde open punt als RekenWereld

## Open vragen (ouder)

Zie `IMPLEMENTATION_PLAN.md` §13: editie en thema van Lijn 3, klanken inspreken, vorm van a/g
en schrijfletter op school, mascotte en naam, werken op `main` of op een branch.

## Klaar

- [x] Zuiniger reviewen: reviewer op Sonnet, één review per fase vóór `main` i.p.v. per commit,
  pre-push-hook bewaakt `main`, afspraken over korte sessies en schermafdrukken (CLAUDE.md)
- [x] Plan v3 goedgekeurd door de reviewer (2026-11-30)
- [x] Fase 2c: overtrekken van b en d aan het eind van elke ronde in stap 1–2 (eerste keer voorgedaan;
  stok en bal met startstip, nummer en pijl; verkeerd om of ernaast doet niets; na 3 keer loslaten
  tekent de bever de lijn); telt niet mee voor de stap; e2e `trace.cjs`
- [x] Fase 2b: hulp bij het bed (tik op het bed of 🛏️: groot bed met mondjes en het handen-bed),
  mondje bij het klanksignaal, dagelijks rondje (eerste ▶ van de dag → meteen het bed; ouder kan
  het uitzetten), tweede lettervorm (stok en bal) bij elke derde leesopdracht in stap 5
- [x] Fase 2a: het bed speelbaar — stap 1–3 (en al stap 4–5), bed-anker, voordoen → zelf
  proberen, kernwoord-signaal, opnamestudio /d/ /b/ /p/, ouder kiest editie + thema, b/d-overzicht,
  plaatjes nakijken, bouwstenen; e2e `bed.cjs`, `studio.cjs` en `layout.cjs`
- [x] Fase 1: b/d-kern — klanken, Lijn 3-curriculum (beide edities, veilige standaard, lezen en
  spellen apart), b/d-woordenlijst, generator met volgorde-regels, adaptiviteit (`ADAPTIVE_RULES`)
- [x] Fase 0: skelet (Vite/TS/PWA, eigen opslag naast RekenWereld, bever, startscherm,
  ouderpoort, Andika meegeleverd, reviewer, hook)
