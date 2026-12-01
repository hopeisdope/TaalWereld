# Handoff

Laatst bijgewerkt: 2026-11-30 (nachtsessie, de ouder slaapt).

## Stand
- Plan v3 goedgekeurd (`IMPLEMENTATION_PLAN.md`). Open vragen voor de ouder in §13 zijn nog niet
  beantwoord; gebouwd met de standaarden uit het plan: veilige letterset (doorsnede beide edities
  t/m thema 3), bever als mascotte (naamloos), kernwoorden zonder opnames.
- Alles staat op branch `claude/keen-keller-pbkabe`; **niets op `main`**, dus nog niet live.
- Fase 0 klaar (alleen lokaal getest; offline ad hoc door de reviewer, nog geen offline-suite): startscherm, kaart (alleen een slapende bever), ouderpoort, wissen, opslag onder
  `taalwereld:` (e2e bewijst dat RekenWereld-data blijft staan).
- Fase 1 klaar (alleen logica + unit-tests, nog niets zichtbaar): `src/lang/` (klanken,
  curriculum, woordenlijst, generator) en `src/state/bd.ts` (stappen, anker, rapport).

## Zo test je
```bash
npm ci
npm run preview:pages &       # http://localhost:4173/TaalWereld/
node e2e/start.cjs
```
`node` moet Playwright kunnen vinden (`NODE_PATH=$(npm root -g)` in de cloudcontainer).
