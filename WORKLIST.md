# Worklist

Lees aan het begin van elke sessie; bijwerken wanneer iets klaar is of erbij komt.

## Nu

- [ ] Fase 2a: Het bed (stap 1–3), kernwoord-signaal, opnamestudio /b/ /d/ /p/, ouder kiest
  editie + thema (de keuze-UI schuift van fase 1 naar 2a; de logica zit al in fase 1)

## Volgende

- [ ] Fase 2b: stap 4–5, minimale paren, tweede lettervorm, dagelijks rondje, handen-bed, mond
- [ ] Fase 2c: overtrekken b, d (p)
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

- [x] Plan v3 goedgekeurd door de reviewer (2026-11-30)
- [x] Fase 1: b/d-kern — klanken, Lijn 3-curriculum (beide edities, veilige standaard, lezen en
  spellen apart), b/d-woordenlijst, generator met volgorde-regels, adaptiviteit (`ADAPTIVE_RULES`)
- [x] Fase 0: skelet (Vite/TS/PWA, eigen opslag naast RekenWereld, bever, startscherm,
  ouderpoort, Andika meegeleverd, reviewer, hook)
