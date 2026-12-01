# TaalWereld

Nederlandstalige taal-/lees-PWA voor een kind van 6 jaar in groep 3, gemaakt voor iPad en iPad
mini, in de lijn van de leesmethode **Lijn 3**. Eerste doel: **b en d** uit elkaar houden
("bolletje links of rechts"). Daarna: klanken, woorden hakken en bouwen, woorden lezen.
Zusje van [RekenWereld](https://github.com/hopeisdope/RekenWereld): dezelfde bediening en spelregels.

- Plan, didactiek en bronnen: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
- Werkafspraken: [CLAUDE.md](CLAUDE.md) · stand van zaken: [WORKLIST.md](WORKLIST.md), [HANDOFF.md](HANDOFF.md)

## Ontwikkelen

```bash
npm ci
npm run dev              # http://localhost:5173/
npm run check            # lint + typecheck + unit-tests + build
npm run preview:pages    # productiebuild op http://localhost:4173/TaalWereld/
node e2e/start.cjs       # browsertests (Playwright met Chromium), preview moet draaien
node e2e/bed.cjs         # het bed: stap 1–5 zonder tekst te lezen
node e2e/studio.cjs      # opnamestudio (nep-microfoon)
node e2e/layout.cjs      # alles in beeld op iPad-formaten
node e2e/trace.cjs       # overtrekken van b en d
```

## Publiceren

Push naar `main` → GitHub Actions bouwt en publiceert naar
`https://hopeisdope.github.io/TaalWereld/`. Eenmalig: *Settings → Pages → Source = GitHub Actions*.

## Privacy

Geen account, geen server, geen netwerkverzoeken naar derden. Voortgang staat alleen op het
apparaat (`localStorage`, sleutels `taalwereld:…`); klank-opnames van een ouder (later) alleen in
IndexedDB op het apparaat. Het kind wordt nooit opgenomen.

## Lettertype

Andika © SIL International, SIL Open Font License 1.1 (`src/assets/fonts/OFL-Andika.txt`).
