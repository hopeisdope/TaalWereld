# IMPLEMENTATION_PLAN — TaalWereld

Status: **plan (v1, ter review)** — nog niets gebouwd. Laatst bijgewerkt: 2026-11-30.

Nederlandstalige taal-/lees-PWA voor een kind van 6 in groep 3, op iPad en iPad mini.
Zusje van [RekenWereld](https://github.com/hopeisdope/RekenWereld): dezelfde stack, werkwijze en
spelregels (spelen zonder lezen, geen tijdsdruk, altijd een ster), zodat het kind de bediening al
kent en de code (opslag, PWA, deploy, mascotte-aanpak, interacties) hergebruikt kan worden.

Twee doelen, in deze volgorde:

1. **b en d uit elkaar houden** ("bolletje links of rechts") — waar het kind nu last van heeft.
2. **Taal bouwen** in de lijn van **Lijn 3**: klank ↔ letter, woorden *hakken* (in klanken
   verdelen en met letters bouwen) en *plakken* (klanken samenvoegen tot een woord dat je leest),
   alleen met letters en woordstructuren die in de klas al aan bod zijn geweest.

---

## 1. Uitgangssituatie

| Onderwerp | Bevinding |
|---|---|
| Repository | `hopeisdope/TaalWereld`, publiek, 1 commit met alleen `README.md` |
| Werkbranch | `claude/keen-keller-pbkabe` (`main` = live, zie §9) |
| Portal | `hopeisdope.github.io` toont 4 tegels (LuMi2D, DozenDoolhof, RekenWereld, Kleurenbus) |
| Sjabloon | RekenWereld: Vite 8 + TS 5.9 strict, Canvas + DOM, vite-plugin-pwa, Vitest, ESLint, Playwright-e2e, reviewer-agent, commit-msg-hook |

## 2. Aansluiten op Lijn 3

### 2.1 Wat Lijn 3 doet (bronnen in §12)

- **Klanken, geen letternamen**: /b/ kort en met stem, niet "bee"; /f/ is "fff", niet "ef".
- **Klankzuivere woorden** eerst: mk/km/mkm (`ik`, `aap`, `dak`), daarna mmkm/mkmm
  (`slak`, `kast`), dan mmkmm, `sch(r)`, `ng`/`nk`, tweelettergrepige samenstellingen en
  verkleinwoorden. "Elementaire leeshandeling" = hakken → plakken.
- **Hakken** (gesproken woord in klanken verdelen; bij spelling met hakkaarten) en **plakken**
  (klanken samenvoegen) zijn de kern van groep 3.
- **Vormgelijke letters ver uit elkaar**: in beide edities komt de **d een thema eerder dan
  de b**, de p kort daarna. Malmberg's tip bij verwarring: **oefen steeds maar één van de twee
  letters**, zodat het geheugen per letter wordt aangesproken; en multisensorisch werken (letter
  "maken"/overtrekken).
- **Hoofdletters** pas in de tweede helft (thema 3+ in editie 1, "lezen plus").

### 2.2 Twee edities — de ouder kiest

De letters per thema verschillen per editie. De app kent beide; in het oudergedeelte kies je
**editie + huidig thema** (of vink je losse letters aan als de klas afwijkt). Alle opdrachten
gebruiken alleen letters tot en met dat thema.

| | Editie 1 (12 thema's, Malmberg-doelenoverzicht) | Nieuwe editie (instapweek + 8 thema's) |
|---|---|---|
| Instap | — | i n k |
| Thema 1 | r d i k aa n e s | s ee t l e d aa r oo m |
| Thema 2 | b oo m ee t a ie | b a ie u o p oe w ei |
| Thema 3 | l u o p oe h ei | h eu g f au ij v ui |
| Thema 4 | w g eu f au | sch uu z ou j ch ng nk (alle letters gehad) |
| Thema 5 | ij v ui sch uu z | herhaling |
| Thema 6 | ou j ch ng nk (alle letters gehad) | herhaling |
| Later | c x y q (thema 11–12) | c q x y (thema 8, kennismaking) |

Woordstructuren per thema (editie 1, uit het doelenoverzicht): t/m 3 mk/km/mkm; 4 + mmkm/mkmm;
5 + tweelettergrepig met herkenbare delen; 6 + mmkmm en samenstellingen. Voor de nieuwe editie
staat dit niet in de bronnen; de app koppelt structuren daar aan "alle letters gehad"
(na thema 4) — **na te vragen bij de leerkracht** (open vraag).

Standaard bij eerste start (eind november): **nieuwe editie, thema 3**. De ouder past het aan;
de b/d-hoek werkt los daarvan omdat b en d dan in beide edities al aangeboden zijn.

Bewust **niet** overnemen: namen, personages, illustraties, kernwoord-plaatjes, verhalen of
het lettertype van Malmberg. TaalWereld volgt de *volgorde en aanpak*, niet het materiaal.
Een eigen mascotte, eigen woordenlijst, eigen beelden.

## 3. Didactiek b/d (het hart van de app)

Uitgangspunt: wie b en d omdraait, heeft **één vast ankerbeeld** nodig dat hij altijd kan
terugvinden, plus veel korte, gespreide oefening, en nooit beide letters tegelijk zolang één
ervan nog niet vastzit.

### 3.1 Het anker: "het bed"

- Het woord **bed** ziet eruit als een bed: de **b** is het hoofdeinde (stok links, bolletje
  rechts = kussen), de **d** het voeteneinde (bolletje links, stok rechts). De mascotte ligt er
  tussenin. Dit beeld komt in elke b/d-opdracht terug en is via een 🛏️-knop altijd op te vragen.
- **Lees- en schrijfrichting** versterken het: we lezen van links naar rechts.
  **b: eerst de stok, dan de buik. d: eerst de buik, dan de stok.** Dat is ook de
  schrijfvolgorde, dus het overtrekken (§3.2) oefent precies hetzelfde.
- **Handen-bed** (filmpje/animatie): twee vuisten met duimen omhoog, knokkels tegen elkaar =
  b-e-d. Werkt zonder links/rechts te benoemen — dat kan het kind op deze leeftijd vaak nog niet.
- **Mond**: /b/ maak je met je lippen (plof, stem aan), /d/ met je tong achter je tanden. Een
  getekende mond bij de lettertegel: lippen dicht voor b, tong zichtbaar voor d.

### 3.2 Opbouw in vijf stappen (één letter tegelijk → samen)

| Stap | Wat | Letters | Anker |
|---|---|---|---|
| 1 | **Eén letter**: overtrekken met de vinger + "zoek alle d's" tussen letters die er niet op lijken (m, s, k, aa, r …) | alleen d (in beide edities eerst geleerd) | altijd zichtbaar |
| 2 | Hetzelfde voor **b** | alleen b | altijd zichtbaar |
| 3 | **Bed-sorteren**: letters b en d vallen; sleep (of tik dan kies) naar het hoofdeinde (b) of voeteneinde (d) | b + d | altijd zichtbaar |
| 4 | **Hoor en kies**: plaatje + woord met een gat (`_ak`, 🏠 = dak); hoor het woord; kies **b** of **d** | b + d (+ p later) | via 🛏️-knop |
| 5 | **Lezen**: woord `bal` → kies het juiste plaatje uit 3 (⚽ / 🦕 / …); en in alle andere spellen komt de spiegelletter als afleider mee | b + d in woorden | weg, 🛏️ blijft |

- Stap 1 en 2 kunnen ook **naast elkaar in dezelfde sessie**, maar nooit in dezelfde opdracht.
- Een stap is "gehaald" volgens pure regels in `ADAPTIVE_RULES` (zoals RekenWereld: nooit op
  één antwoord; bv. 8 van de laatste 10 goed zonder anker → anker naar 🛏️-knop). Bij 2
  b/d-fouten op rij gaat het anker weer vast in beeld en komt er één stap terug.
- **Woordkeuze** (pure lijst + tests): b/d alleen **vooraan** of midden in het woord. Een
  eind-d klinkt als /t/ (`hond`) en een eind-b als /p/ (`web`) — niet klankzuiver, dus niet
  gebruiken in hoor-en-kies.
- **Feedback bij een b/d-fout** (vriendelijk, geen strafpunt): de gekozen letter klapt om naar de
  goede kant, het bed licht op met de goede kant, mascotte wijst. Daarna mag het kind opnieuw.
- **p** komt pas als b en d samen stabiel zijn (stap 4+), als derde tegel; vorm = b omlaag
  gespiegeld, klank = "de fluisterversie van b".
- **Dagelijks rondje**: elke sessie begint (als de ouder dat aanzet, standaard aan) met een
  warm-up van 6 korte b/d-opdrachten, ~1 minuut. Kort en vaak werkt beter dan lang.

### 3.3 Overtrekken (vinger-schrijven)

Lijn 3 laat letters "maken"; motorisch geheugen helpt bij spiegelletters. Per letter een
SVG-pad met startstip, pijlen en volgorde (b: stok omlaag, dan omhoog en rond naar rechts;
d: rondje tegen de klok in, dan de stok). Controle is ruim: het kind moet ongeveer langs het
pad, in de goede volgorde en richting. Geen schrijfletter (verbonden schrift); alleen de
**leesletter**, want dat is wat het kind leest.

## 4. Speelwereld

Eigen mascotte in dezelfde SVG-stijl als Uil Ollie, met houdingen (wijzen, blij, nadenken,
zwaaien, slapen). Voorstel: **een bever** — die bouwt (dammen van letterblokken), past bij "taal
bouwen". Naam kiest het kind (in het oudergedeelte in te stellen; geen naam in de code).

Kaart met vier plekken (iconen, geen labels nodig), ontgrendelen zoals in RekenWereld:

| Plek | Inhoud | Open |
|---|---|---|
| 🛏️ **Het bed** | b/d-module (§3), 5 stappen | **meteen** (wordt aangewezen) |
| 🔤 **Klankenmarkt** | klank ↔ letter: hoor een klank → tik de letter; zie een letter → tik het plaatje dat met die klank begint | meteen |
| 🧱 **Bouwplaats** | **woorden bouwen** (hakken/spellen): plaatje 🐟 → 3 vakjes → sleep v, i, s erin (tik-alternatief); eerst "hoeveel klanken hoor je?" (blokjes tikken) | na 1 ronde Klankenmarkt |
| 🌉 **Leesbrug** | **lezen** (plakken): woord `vis` → kies plaatje uit 3; de brug groeit met elk woord. Later flitsen (woord kort zichtbaar) en zinnetjes met plaatje | na 1 ronde Bouwplaats |

- Missies van 3 rondes à ~6 opdrachten; elke nieuwe soort opdracht eerst voorgedaan
  (voordoen → zelf proberen), wijzende hand bij 5 s niets doen.
- Beloning: één verzamelobject per ronde (bv. een bouwsteen voor het huis van de bever dat
  stap voor stap afkomt), sterren, confetti; nooit minder dan één ster.

### 4.1 Spelen zonder lezen — in een leesapp

De **instructies** moeten zonder lezen te begrijpen zijn (beeld, hand, voordoen, optioneel
spraak). De **inhoud** is juist lezen, maar alleen met letters die het kind al heeft gehad.
Een leesopdracht wordt nooit voorgelezen vóór het antwoord (dan raad je in plaats van lees je);
pas na het antwoord hoort het kind het woord als bevestiging.

## 5. Geluid: klanken en woorden

Het belangrijkste technische risico. Een iPad-stem (Web Speech) zegt bij "b" de letternaam
"bee" — precies wat Lijn 3 niet wil. Losse klanken kunnen dus **niet** via spraaksynthese.

| Wat | Hoe |
|---|---|
| **Hele woorden** (`dak`, `vis`) en korte instructies | lokale Nederlandse iPad-stem (Web Speech, `localService`, net als RekenWereld). Werkt goed voor woorden. |
| **Losse klanken** (/b/, /fff/, /ui/) | **opnames**. Voorstel: een **opnamestudio in het oudergedeelte** — de ouder spreekt elke klank één keer in (± 37 korte opnames, ~5 min), afspelen ter controle, opnieuw als het niet goed is. Bewaard in IndexedDB op het apparaat (niet in de publieke repo, geen netwerk). |
| Zonder opnames | klank-opdrachten gebruiken het **kernwoord** ("hoor: *dak* — met welke letter begint het?") in plaats van de losse klank; alles blijft speelbaar. |

Opnemen: `MediaRecorder` + `getUserMedia` (Safari 14.3+), alleen in het oudergedeelte, met
toestemmingsvraag. **De app neemt het kind nooit op** en gebruikt geen spraakherkenning.

Let op (zie §11): de opnames staan alleen in de opslag van de beginscherm-app. Opnieuw installeren
of opslag wissen = opnieuw inspreken; daarom komt er een export/import (zip-bestand) bij.

## 6. Letters op het scherm

- De letters moeten lijken op de **leesletter** uit school: rechte stok, rond bolletje, geen
  schreef, b en d exacte spiegelbeelden, enkelverdiepings-**ɑ** als de school die gebruikt.
- Voorstel: lettertype **Andika** (SIL Open Font License, ontworpen voor beginnende lezers),
  **zelf meegeleverd** en gesubset (alleen a–z, A–Z, leestekens; geen CDN), met de
  enkelverdiepings-a/g als de school die gebruikt (ouder bevestigt met een schoolboekje).
- Voor overtrekken eigen SVG-paden per letter (eerst b, d, p; later de rest), in dezelfde vorm
  als het lettertype; een unit-test controleert dat b en d gespiegeld zijn.
- Kleine letters standaard; hoofdletters pas vanaf het thema waarin de klas ze krijgt.
- Grote letters (≥ 72 px in opdrachten), veel witruimte, letterafstand iets ruimer.

## 7. Architectuur

Zelfde lagen als RekenWereld; afhankelijkheden alleen naar beneden.

```
src/
  main.ts, pwa.ts                     (overgenomen)
  lang/        PUUR – taalkennis
    graphemes.ts     alle klanken/letters: id ('b','oo','sch'), soort (klinker, medeklinker,
                     tweeteken), spiegelpartner (b↔d, b↔p), klankzuiver ja/nee
    curriculum.ts    Lijn 3 per editie: thema → nieuwe letters, woordstructuren, hoofdletters
    lexicon.ts       woordenlijst: { word: 'dak', graphemes: ['d','aa'... ], structure: 'mkm',
                     pure: true, picture: '🏠'|svg-id, unambiguous: true }
    segment.ts       woord → klanken (vanuit lexicon; geen algemene Nederlandse uitspraakregels)
    generate.ts      opdrachten maken uit bekende letters + vaardigheid + niveau; afleiders
                     (spiegelletter, klinkerwissel aa/a, één klank anders)
    skills.ts        vaardigheden en niveaus (enige plek met grenzen)
  missions/    PUUR – plekken, rondes, voorbeelden (demos.ts), kaart
  state/       PUUR – sessie, voortgang, mastery + ADAPTIVE_RULES, b/d-stap, instellingen
  storage/     localStorage (voortgang, schema + migraties), IndexedDB (opnames)
  presentation/
    interactions/  knoppen, slepen-naar-vakje (bouwen), sorteren (bed), overtrekken
    screens/       kaart, missie, resultaat, ouder (incl. opnamestudio, editie/thema)
    audio/         klank-opnames afspelen, woorden via spraak, effecten (Web Audio)
    mascot.ts      nieuwe mascotte (SVG)
```

**Hergebruik**: RekenWereld-bestanden worden *gekopieerd en aangepast*, niet gedeeld via een
pakket (twee kleine apps, geen extra bouwketen). Overnemen: `vite.config.ts`, deploy-workflow,
`storage/`, `pwa.ts`, `portal.ts`, `speech.ts`, `sound.ts`, `motion.ts`, drag-interactie,
hulphand/voordoen-mechaniek, ouderpoort, e2e-helpers, reviewer-agent, commit-msg-hook.

### 7.1 Woordenlijst (de inhoud)

- Handmatig samengesteld, ±150 woorden, elk met een plaatje dat een kind van 6 **zonder twijfel**
  met dát woord benoemt (🐟 = vis, niet "zalm"; 🏠 is "huis", dus níet voor "dak" — dak krijgt een
  eigen SVG). Twijfelgevallen eruit. Emoji zien er op de iPad anders uit dan in de test-browser;
  bij twijfel een eigen SVG. Lijst wordt één keer door de ouder nagekeken (screenshot-pagina).
- Unit-tests: elk woord is klankzuiver waar dat geëist wordt; `graphemes.join('') === word`;
  structuur klopt met de klanken; elk woord is bereikbaar in minstens één thema; geen
  plaatje dubbel; b/d-woorden alleen met b/d vooraan of midden.
- Geen woorden die eng, gemeen of verwarrend zijn; geen eigennamen.

## 8. Fasen

Elke fase eindigt speelbaar en live; elke commit apart gereviewd (§9).

| Fase | Inhoud | Klaar als |
|---|---|---|
| **0 Skelet** | RekenWereld-infrastructuur overnemen; lege startpagina met mascotte en ▶; deploy naar Pages; CLAUDE.md, WORKLIST, HANDOFF, reviewer, hook | `npm run check` groen, Pages-URL laadt op iPad, offline start |
| **1 Taalkern** | `lang/` compleet + tests: graphemes, curriculum (beide edities), lexicon (eerste ~80 woorden), generator. Oudergedeelte minimaal: editie + thema | elk thema levert genoeg opdrachten; tests op alle regels uit §7.1 |
| **2 Het bed (b/d)** | Lettertype; overtrekken b/d; stap 1–5 uit §3.2; bed-anker + 🛏️-knop; b/d-mastery; dagelijks rondje | kind kan de vijf stappen zonder lezen doorlopen (e2e `nonreading`); anker verdwijnt/keert terug volgens regels (unit) |
| **3 Klankenmarkt** | klank → letter, letter → plaatje; opnamestudio + kernwoord-terugval | speelbaar zonder opnames én met opnames |
| **4 Bouwplaats** | klanken tellen; woord bouwen met lettertegels (slepen + tikken), spiegelletter als afleider | mkm-woorden van het huidige thema; fout → vakje kleurt, hulphand |
| **5 Leesbrug** | woord → plaatje; daarna flitsen en zinnetjes; mmkm/mkmm vanaf het juiste thema | structuren volgen de thema-instelling (unit) |
| **6 Voortgang & ouder** | overzicht per vaardigheid + **b/d-verwarring** (% goed laatste 20, stap, anker aan/uit); niveau-override; reset; export/import opnames + voortgang | ouder ziet in één blik hoe het met b/d gaat |
| **7 Portal + iPad-check** | tegel in `hopeisdope.github.io` (aparte repo, aparte toestemming); handmatige checklist op iPad en iPad mini | tegel werkt; checklist afgevinkt |

**MVP voor het kind = fase 0–2**: de b/d-hulp staat er dan al, los van de rest. Fase 3–5 maken
er "taal bouwen" van.

## 9. Werkwijze

- Zelfde regels als RekenWereld: reviewer-agent keurt **elk plan en elke commit** goed
  (`Reviewed-by: reviewer-agent`), `npm run check` + e2e vóór review, commit-msg-hook.
- Ontwikkelen op de werkbranch; naar `main` (= live voor het kind) alleen met toestemming van de
  ouder. Werkt de ouder liever direct op `main` zoals bij RekenWereld, dan wordt dat in
  `CLAUDE.md` vastgelegd.
- Publieke repo: geen naam, foto, stem of andere gegevens van het kind (of de ouder) in code,
  commits, issues of meegeleverde bestanden. Opnames blijven op het apparaat.
- Geen externe netwerkverzoeken (geen CDN, fonts van buiten, analytics).

## 10. Toegankelijkheid en spelregels (uit RekenWereld, ongewijzigd)

Knoppen ≥ 88×88 CSS-px; slepen altijd met tik-alternatief; `reducedMotion()`; geen tijdsdruk
(ook flitsen: het woord komt terug als het kind het wil); geen strafpunten; altijd ≥ 1 ster;
nooit twee opdrachten na elkaar met hetzelfde antwoord; één ding per plaatje.

## 11. Risico's

| Risico | Aanpak |
|---|---|
| Losse klanken klinken verkeerd via spraaksynthese | opnames door ouder; kernwoord-terugval (§5) |
| Opnames/voortgang weg (Safari wist opslag, aparte opslag Safari ↔ beginscherm) | spelen vanaf beginscherm; `storage.persist()`; export/import |
| Plaatje roept ander woord op → kind "leest" goed maar kiest fout | gecureerde lijst, ouder-check, eigen SVG bij twijfel, unit-test op unieke plaatjes |
| Klas wijkt af van de editie-volgorde | ouder kan losse letters aan/uit zetten |
| Lettervorm wijkt af van school (bv. a/g) | lettertype-instelling; ouder vergelijkt met schoolboekje |
| Anker wordt een kruk | vaste regels om het anker af te bouwen; 🛏️ blijft opvraagbaar |
| Kind raakt gefrustreerd bij veel b/d | korte rondjes (6), b/d gemengd met succesvolle andere letters, altijd ster |
| Emoji verschillen per apparaat | test-screenshots op iPad-formaat; bij twijfel SVG |
| Font vergroot de app | subset, ~30–60 kB woff2, precached |

## 12. Bronnen

- Malmberg, *Lijn 3 — Overzichten van alle doelen per thema* (editie 1, 12 thema's):
  onderwijsvanmorgen.nl/wp-content/uploads/2021/07/Lijn-3-Overzicht-alle-doelen-per-thema-schemas.pdf
- Malmberg, *Lijn 3 — Letters leren* (vormgelijke letters op afstand; "steeds maar één letter"):
  onderwijsvanmorgen.nl/wp-content/uploads/2021/04/Lijn-3_-Letters-leren.pdf
- aapnootlees.nl/klanken/lijn-3/ en /klanken/lijn-3-editie-1/ (volgorde per editie, uitspraaktips)
- aapnootlees.nl/klanken/b/ (b met lippen, d met tong; p = fluister-b)

## 13. Open vragen voor de ouder

1. Welke editie van Lijn 3 gebruikt de school, en in welk thema zit de klas nu? Welke
   woordstructuren (mmkm, tweelettergrepig) zijn al geweest?
2. Wil je de klanken zelf inspreken in de app (± 5 minuten), of eerst zonder opnames
   (kernwoord-terugval)?
3. Hoe ziet de a en g in de schoolboekjes eruit (één of twee "verdiepingen")?
4. Mascotte: bever goed? Mag het kind de naam kiezen?
5. Direct naar `main` werken zoals bij RekenWereld, of eerst via deze branch?
