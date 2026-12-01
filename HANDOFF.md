# Handoff

Laatst bijgewerkt: 2026-12-01 (nachtsessie, de ouder slaapt).

## Stand
- Plan v3 goedgekeurd (`IMPLEMENTATION_PLAN.md`). Open vragen voor de ouder in §13 zijn nog niet
  beantwoord; gebouwd met de standaarden uit het plan: veilige letterset (doorsnede beide edities
  t/m thema 3), bever als mascotte (naamloos), kernwoorden zonder opnames.
- Alles staat op branch `claude/keen-keller-pbkabe`; **niets op `main`**, dus nog niet live.
- Fase 0 klaar (alleen lokaal getest; offline ad hoc door de reviewer, nog geen offline-suite): startscherm, kaart, ouderpoort, wissen, opslag onder
  `taalwereld:` (e2e bewijst dat RekenWereld-data blijft staan).
- Fase 1 klaar (alleen logica + unit-tests, nog niets zichtbaar): `src/lang/` (klanken,
  curriculum, woordenlijst, generator) en `src/state/bd.ts` (stappen, anker, rapport).

- Fase 2a klaar: het bed is speelbaar. Stap 1 (alleen d) → stap 2 (alleen b, op zijn vroegst de
  volgende dag) → stap 3 (sorteren naar het bed) → stap 4 (woord horen, b/d kiezen) → stap 5
  (plaatje, doos of boos). Oudergedeelte: editie/thema, b/d-overzicht, stap vastzetten, klanken
  inspreken (d, b, p), plaatjes nakijken.

- Fase 2b klaar: tik op het bed (of 🛏️) voor hulp met mondjes en het handen-bed; de eerste ▶ van
  de dag start meteen een rondje in het bed (uit te zetten bij de ouders); in stap 5 staat elke
  derde opdracht in een tweede lettervorm (stok en bal).
  In stap 1–2 toont de hulp alleen de letter van de opdracht (één letter tegelijk); het volledige
  venster met beide mondjes en het handen-bed komt vanaf stap 3.
- Afwijkingen van het plan: het handen-bed is een stilstaand plaatje, geen animatie (eerst kijken of
  het kind het zo snapt). Overtrekken van de b: na de stok loslaten en opnieuw beginnen bij de stip
  op de stok (plan: doorschrijven "terug omhoog"). Na 3 mislukte pogingen tekent de bever de lijn
  en telt die als gedaan (plan: "mag het opnieuw"), zodat het kind nooit vastloopt.
- Fase 2c klaar: in stap 1–2 sluit elke ronde af met overtrekken van de letter (✍️), zonder
  afkeuren; telt niet mee voor de stap.
- Nog niet: fase 3 (Klankenmarkt) en verder.

## Wat observeren bij de eerste keer spelen
- Snapt het kind zonder uitleg wat het moet doen na het voordoen (👀) en zelf proberen (🙋)?
- Herkent het de doos en de bal; zegt het "doos" en niet "pakje"/"kist"?
- Kijkt het naar het bed als het twijfelt? Wordt het bed een kruk (altijd eerst kijken)?
- Slepen of tikken naar het bed: wat doet het kind uit zichzelf?
- Is een ronde van 6 opdrachten te lang of te kort? Vindt het kind het dagelijkse rondje fijn of irritant?
- Begrijpt het kind het handen-bed (duimen omhoog, handpalmen naar zich toe)?
- Overtrekken: lukt de startstip-regel (beginnen bij de groene stip)? Te streng of te los?

## Zo test je
```bash
npm ci
npm run preview:pages &       # http://localhost:4173/TaalWereld/
node e2e/start.cjs
node e2e/bed.cjs       # hele b/d-leerlijn, zonder tekst te lezen (± 4 min)
node e2e/studio.cjs    # opnamestudio met nep-microfoon
node e2e/layout.cjs    # alles in beeld op iPad-formaten (staand/liggend)
node e2e/trace.cjs     # overtrekken met de vinger
```
`node` moet Playwright kunnen vinden (`NODE_PATH=$(npm root -g)` in de cloudcontainer).
