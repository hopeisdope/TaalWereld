# IMPLEMENTATION_PLAN — TaalWereld

Status: **plan v3 — goedgekeurd door de reviewer (3 rondes)**, wacht op antwoorden van de ouder (§13) — nog niets gebouwd.
Laatst bijgewerkt: 2026-11-30.

Nederlandstalige taal-/lees-PWA voor een kind van 6 in groep 3, op iPad en iPad mini.
Zusje van [RekenWereld](https://github.com/hopeisdope/RekenWereld): dezelfde stack, werkwijze en
spelregels (spelen zonder lezen, geen tijdsdruk, altijd een ster), zodat het kind de bediening al
kent en code hergebruikt kan worden.

Twee doelen, in deze volgorde:

1. **b en d uit elkaar houden** ("bolletje links of rechts") — waar het kind nu last van heeft.
2. **Taal bouwen** in de lijn van **Lijn 3**: klank ↔ letter, woorden *hakken* (in klanken
   verdelen en met letters bouwen) en *plakken* (klanken samenvoegen tot een woord dat je leest),
   alleen met letters en woordstructuren die in de klas al aan bod zijn geweest.

---

## 1. Uitgangssituatie

| Onderwerp | Bevinding |
|---|---|
| Repository | `hopeisdope/TaalWereld`, publiek, alleen `README.md` + dit plan |
| Werkbranch | `claude/keen-keller-pbkabe` (`main` = live, zie §9) |
| Hosting | GitHub Pages op `hopeisdope.github.io/TaalWereld/` — **dezelfde origin als RekenWereld** (zie §7.2) |
| Portal | `hopeisdope.github.io` toont 4 tegels (LuMi2D, DozenDoolhof, RekenWereld, Kleurenbus) |
| Sjabloon | RekenWereld: Vite 8 + TS 5.9 strict, Canvas + DOM, vite-plugin-pwa, Vitest, ESLint, Playwright-e2e (lokaal, niet in CI), reviewer-agent, commit-msg-hook |

## 2. Aansluiten op Lijn 3

### 2.1 Wat Lijn 3 doet (bronnen in §12)

- **Klanken, geen letternamen**: /b/ kort en met stem, niet "bee"; /f/ is "fff", niet "ef".
- **Klankzuivere woorden** eerst: mk/km/mkm (`ik`, `aap`, `dak`), daarna mmkm/mkmm
  (`slak`, `kast`), later mmkmm, `sch(r)`, `ng`/`nk`, tweelettergrepige woorden.
  "Elementaire leeshandeling" = hakken → plakken.
- **Hakken** (gesproken woord in klanken verdelen; bij spelling met hakkaarten) en **plakken**
  (klanken samenvoegen) zijn de kern van groep 3.
- **Lezen en spellen lopen niet gelijk op**: de meeste letters worden een thema later gespeld
  dan gelezen (alleen r d i k aa n in hetzelfde thema), en mmkmm komt bij spelling later dan bij
  lezen (mmkm/mkmm komen in thema 4 voor allebei). De app houdt daarom per thema aparte lees- en spellingsets bij.
- **b en d**: in beide edities komt de **d een thema eerder dan de b**. Malmberg's tip bij
  letters die het kind verwart: **laat steeds maar één van de twee letters oefenen**, zodat het
  geheugen per letter wordt aangesproken; verder multisensorisch werken (letter "maken") en
  letters in verschillende lettervormen laten zien.
- **Hoofdletters** in de basislijn pas in thema 7 (editie 1); in thema 3–4 alleen voor "lezen plus".
- **Eind-b/-d** (`web`, `hond`) is in editie 1 pas in thema 7 een leesmoeilijkheid.

### 2.2 Edities — de ouder kiest bij de eerste start

De letters per thema verschillen per editie. Bij de eerste start kiest de ouder **editie +
huidig thema** (verplichte stap in het oudergedeelte; tot dan alleen de veilige standaard hieronder).
Losse letters aan/uit zetten kan als de klas afwijkt.

**Editie 1** (12 thema's) — nagekeken tegen het Malmberg-doelenoverzicht (lezen basis / spelling):

| Thema | Nieuw bij **lezen** | Nieuw bij **spellen** | Structuren **lezen** | Structuren **spellen** |
|---|---|---|---|---|
| 1 | r d i k aa n e s | r d i k aa n | mk, km, mkm | mk, km, mkm |
| 2 | b oo m ee t a ie | e s b oo m ee | mk, km, mkm | mk, km, mkm |
| 3 | l u o p oe h ei | t a ie l u o | mk, km, mkm | mk, km, mkm |
| 4 | w g eu f au | p oe h ei w | + mmkm, mkmm | + mmkm, mkmm |
| 5 | ij v ui sch uu z | g eu f au ij | (geen nieuwe) | (geen nieuwe) |
| 6 | ou j ch ng nk (alle letters gehad) | v ui sch uu z ou | + mmkmm, samenstellingen | (geen nieuwe) |
| 7 | hoofdletters, eind-b/-d/-dt | **onbekend** (bron stopt hier) | + mkmmm, mmmkm | onbekend |

De spelling van j, ch, ng en nk staat niet in de bron: die worden in de Bouwplaats pas gebruikt
als de ouder ze aanzet. De **Bouwplaats volgt de spellingkolommen**, de Leesbrug de leeskolommen.

**Nieuwe editie** (instapweek + 8 thema's) — **alleen** van aapnootlees.nl, niet bij Malmberg
nagekeken; spellingvolgorde en woordstructuren onbekend:

| Instap | Thema 1 | Thema 2 | Thema 3 | Thema 4 |
|---|---|---|---|---|
| i n k | s ee t l e d aa r oo m | b a ie u o p oe w ei | h eu g f au ij v ui | sch uu z ou j ch ng nk |

Voor de nieuwe editie geldt tot de ouder het anders weet: spellen = lezen van het vorige thema;
alleen mk/km/mkm tot "alle letters gehad".

**Veilige standaard** (vóór de ouderkeuze): de doorsnede die in beide edities t/m thema 3 zit —
lezen: `r d i k aa n e s b oo m ee t a ie l u o p oe h ei`, spellen: die van editie 1 t/m 3,
alleen mk/km/mkm. Er wordt pas **één** editie volledig uitgewerkt nadat de ouder heeft gezegd welke
de school gebruikt (open vraag 1); de andere blijft hooguit een lettertabel.

Bewust **niet** overnemen: namen, personages, illustraties, kernwoord-plaatjes, verhalen of
het lettertype van Malmberg. TaalWereld volgt de *volgorde en aanpak*, niet het materiaal.

## 3. Didactiek b/d (het hart van de app)

Uitgangspunt: één vast ankerbeeld dat het kind altijd kan terugvinden, veel korte gespreide
oefening, en **één letter tegelijk tot die vastzit** (Malmberg).

### 3.1 Het anker: "het bed"

- Het woord **bed** ziet eruit als een bed: de **b** is het hoofdeinde (stok links, bolletje
  rechts), de **d** het voeteneinde (bolletje links, stok rechts). De mascotte ligt ertussen.
  Het beeld komt in elke b/d-opdracht terug of is via een 🛏️-knop op te vragen. *bed* is alleen
  een **beeld**: het woord zelf is niet klankzuiver (eind-d = /t/) en komt nooit in hoor- of
  hak-opdrachten.
- **Lees- en schrijfrichting** versterken het: we lezen van links naar rechts.
  **b: eerst de stok, dan de buik. d: eerst de buik, dan de stok.** Dat is ook de
  schrijfvolgorde, dus overtrekken (§3.4) oefent hetzelfde.
- **Handen-bed**: twee vuisten, duimen omhoog, knokkels tegen elkaar = b-e-d. Als SVG-animatie
  **vanuit het eigen perspectief van het kind** (handen van achteren gezien, zoals je naar je
  eigen handen kijkt). Een beeld van voren zou spiegelen tot "d-e-b". Geen video van echte handen.
  De ouder kijkt de animatie één keer na.
- **Mond**: /b/ maak je met je lippen (plof, stem aan), /d/ met je tong achter je tanden. Een
  getekende mond bij de lettertegel: lippen dicht voor b, tong zichtbaar voor d.

### 3.2 Waar komt de klank vandaan? (signaal per opdracht)

Een "zoek de d"-opdracht zonder klank is vormen matchen en oefent de koppeling niet. Daarom
heeft elke b/d-**luister**opdracht (stap 1, 2 en 4) een **klanksignaal dat zonder lezen werkt**, al vanaf de eerste versie:

1. de **klank-opname** van /b/ of /d/ (opnamestudio, §5) als die er is;
2. anders het **kernwoord**: plaatje + gesproken woord via de iPad-stem. Hele woorden spreekt
   de iPad-stem goed uit;
3. is er ook geen lokale Nederlandse stem, dan is het **plaatje alleen** het minimale signaal.

Kernwoorden: **doos** voor d en **bal** voor b, allebei als **eigen SVG** (geen emoji). De doos
is een open, lege kartonnen doos — geen strik of pakpapier: 📦 ziet er op iOS uit als een pakje,
en "pakje" (rond Sinterklaas!) roept juist /p/ op. De bal is een gewone speelbal, geen voetbal.
Beide zitten in de ouder-check (§7.3).

De opnamestudio voor alleen **/b/, /d/, /p/** komt daarom al in fase 2a (zie §8); de rest in fase 3.

### 3.3 Opbouw in vijf stappen

| Stap | Wat | Letters | Anker |
|---|---|---|---|
| 1 | **Alleen d**: hoor /d/ (of "doos" + doos-SVG) → tik alle d's tussen letters die er niet op lijken (m, s, k, aa, r …); overtrekken komt erbij in fase 2c | alleen d | altijd in beeld |
| 2 | **Alleen b**, zelfde opdrachten — pas na het halen van stap 1, en **op zijn vroegst de volgende kalenderdag** | alleen b | altijd in beeld |
| 3 | **Bed-sorteren**: losse b- en d-tegels liggen klaar (niets valt, niets beweegt weg); sleep naar het hoofdeinde (b) of voeteneinde (d), of tik tegel en dan bedkant | b + d | altijd in beeld |
| 4 | **Hoor en kies**: plaatje + woord met gat (`_oos` bij de doos) → hoor het woord → kies **b** of **d**. Dit is een luister-/spellingtaak: het woord horen is hier de bedoeling | b + d (+ p later) | via 🛏️-knop |
| 5 | **Lezen met minimaal paar**: één plaatje (doos) → kies het woord: `doos` of `boos`. Alleen het doelwoord hoeft tekenbaar te zijn; de afleider is altijd het (echte) woord met de spiegelletter, zodat b/d echt de beslissing is. Wordt niet voorgelezen vóór het antwoord | b + d in woorden | weg; 🛏️ blijft |

- Stap 2+ is geblokkeerd zolang het ingestelde thema de b nog niet bevat.
- **Wat "hetzelfde antwoord" is** (voor §10):
  - stap 1–2: het antwoord is de verzameling **posities** van de doelletters; aantal (2–4) en
    posities wisselen per opdracht, nooit twee keer dezelfde indeling na elkaar;
  - stap 3: de mix van b- en d-tegels wisselt per opdracht (nooit alle tegels dezelfde letter,
    verhouding varieert);
  - stap 4–5 (twee keuzes): gebalanceerde pseudo-random volgorde van b/d, **hoogstens 3 keer
    hetzelfde op rij en hoogstens 3 wissels op rij** (dus nooit lang b,d,b,d); in stap 5 staat het
    goede woord willekeurig links of rechts, met dezelfde regel voor de plek;
  - de regels gelden ook over de grens voorbeeld → zelf proberen → eerste opdracht (zoals
    RekenWereld).
  Dit vervangt voor deze opdrachten de regel "nooit twee keer na elkaar hetzelfde antwoord" (§10).
  Vastgelegd in `lang/generate.ts`, met unit-tests over 1000 reeksen.
- **Woordkeuze** (pure lijst + tests):
  - **luister-/spellingopdrachten** (stap 4, Bouwplaats): b/d **altijd vooraan**, nooit
    achteraan — ook niet na thema 7. Bij `hon_` hoort het kind /t/; b of d kiezen is dan een
    spellingregel (verlengen), geen klank-letterkoppeling. Unit-test;
  - **leesopdrachten** (stap 5, Leesbrug): b/d vooraan; eind-b/-d pas vanaf het thema waarin het
    als leesmoeilijkheid komt (editie 1: thema 7).
  - Minimale paren met een **tekenbaar doelwoord** (eigen SVG); de afleider moet een echt,
    kindvriendelijk woord zijn maar hoeft niet tekenbaar: doos→boos, boos→doos, bal→dal,
    boek→doek, buik→duik, bek→dek, dak→bak. Elk paar alleen als beide woorden binnen de
    ingestelde **leesset** vallen. *bek* ("snavel") en *dak* (los dak = "huis") zijn twijfelachtig
    als doelplaatje: alleen na goedkeuring in de ouder-check, anders alleen als afleider. Geen bier/dier, geen emoji 🏠/🦕/⚽/📦.
- **p** komt pas als b en d samen stabiel zijn (stap 4+), als derde tegel; vorm = b naar beneden
  gespiegeld, klank = "de fluisterversie van b".
- In stap 5 en later verschijnen b en d af en toe in een **tweede lettervorm** (Malmberg-tip),
  zodat het kind de vorm herkent en niet één plaatje onthoudt.

### 3.4 Overtrekken (vinger-schrijven, fase 2c)

Per letter een SVG-pad met startstip, pijl en volgorde.
- **b**: stok van boven naar beneden; dan terug omhoog tot halverwege en met de klok mee rond
  naar rechts.
- **d**: rondje beginnen bij "2 uur", tegen de klok in rond; dan de stok van boven naar beneden
  langs de rechterkant.

Controle is ruim (ongeveer langs het pad, goede volgorde en richting) en **keurt nooit af**:
lukt het niet, dan doet de mascotte het voor en mag het opnieuw. Alleen de **leesletter**, geen
verbonden schrift. Welke schrijfletter de school gebruikt is een open vraag.

### 3.5 Adaptiviteit b/d (één model, in `ADAPTIVE_RULES`)

Alleen de **eerste poging** per opdracht telt (na een fout ziet het kind het goede antwoord al).

| Regel | Waarde (begin, bij te stellen) |
|---|---|
| Naar de volgende stap | ≥ 8 van de laatste 10 eerste pogingen goed, minstens 10 opdrachten in de stap |
| Anker terug in beeld (stap 4–5) | 2 b/d-fouten op rij → anker 3 opdrachten lang vast in beeld |
| Stap terug | < 5 van de laatste 10 goed (niet op 2 fouten: bij 50% kans geeft dat jojo-gedrag) |
| Ouder | kan de stap vastzetten; ouderinstelling gaat voor |

Nooit een stap op basis van één antwoord. Pure functies, volledig unit-getest.

### 3.6 Feedback, hulp en ritme

- **Fout** (geen strafpunt, geen naar geluid): de gekozen letter klapt om naar de goede kant,
  de goede bedkant licht op, de mascotte wijst. Dan nog een poging (telt niet mee).
- **Wijzende hand na 5 s niets doen** alleen bij voordoen/zelf proberen, niet in gewone b/d-
  opdrachten: daar zou de hand het antwoord verklappen. Wel: in stap 4–5 pulseert na 8 s niets
  doen de 🛏️-knop (in stap 1–3 staat het anker al vast in beeld).
- **Dagelijks rondje**: bij elke start (ouder kan het uitzetten) 6 korte opdrachten uit de
  **huidige** stap (bij stap 1 dus alleen d), ~1 minuut. Kort en vaak werkt beter dan lang.

## 4. Speelwereld

Eigen mascotte in dezelfde SVG-stijl als Uil Ollie, met houdingen (wijzen, blij, nadenken,
zwaaien, slapen). Voorstel: **een bever** — die bouwt, past bij "taal bouwen". De naam kiest het
kind (ouderinstelling; geen naam in de code).

Kaart met vier plekken (iconen, geen labels nodig), ontgrendelen zoals in RekenWereld. In fase 2
staat **alleen het bed** op de kaart; de andere plekken komen erbij in hun eigen fase.

| Plek | Inhoud | Open |
|---|---|---|
| 🛏️ **Het bed** | b/d (§3) | meteen (wordt aangewezen) |
| 🔤 **Klankenmarkt** | klank ↔ letter: hoor een klank → tik de letter; zie een letter → tik het plaatje met die klank | meteen (vanaf fase 3) |
| 🧱 **Bouwplaats** | **woorden bouwen** (hakken/spellen): eerst "hoeveel klanken hoor je?" (blokjes tikken), dan plaatje 🐟 → 3 vakjes → sleep of tik v, i, s erin. Gebruikt de **spellingset** | na 1 ronde Klankenmarkt |
| 🌉 **Leesbrug** | **lezen** (plakken): woord `vis` → kies plaatje uit 3; de brug groeit. Later flitsen (woord kort zichtbaar, komt terug op verzoek). Gebruikt de **leesset** | na 1 ronde Bouwplaats |

- Missies van 3 rondes à ~6 opdrachten; elke nieuwe soort opdracht eerst voorgedaan
  (voordoen → zelf proberen).
- Beloning: één bouwsteen per ronde voor het huis van de bever, sterren, confetti; nooit minder
  dan één ster.
- Zinnetjes lezen staat **niet** in dit plan: daar zijn niet-klankzuivere woordjes (de, een, is)
  voor nodig. Later, per thema bepaald.

### 4.1 Spelen zonder lezen — in een leesapp

**Instructies** zijn zonder lezen te begrijpen (beeld, hand, voordoen, optioneel spraak). De
**inhoud** is lezen, maar alleen met letters die het kind al heeft gehad.
- Een **leesopdracht** (Leesbrug, b/d-stap 5) wordt nooit voorgelezen vóór het antwoord; daarna
  wel, als bevestiging.
- Een **luister-/spellingopdracht** (Klankenmarkt, Bouwplaats, b/d-stap 1–4) laat het woord of de
  klank juist horen: dat is de opdracht.

## 5. Geluid: klanken en woorden

Een iPad-stem (Web Speech) zegt bij "b" de letternaam "bee" — wat Lijn 3 juist niet wil.

| Wat | Hoe |
|---|---|
| **Hele woorden** (`doos`, `vis`) | lokale Nederlandse iPad-stem (Web Speech, `localService`, zoals RekenWereld) |
| **Gesproken instructies** | idem, maar **nooit met losse letters of klanken** erin ("zoek de d" wordt "dee"). Regel + unit-test op `texts.ts` |
| **Losse klanken** (/b/, /fff/, /ui/) | alleen uit **opnames** van de ouder (opnamestudio) |
| **Zonder opname** | het **kernwoord** (plaatje + gesproken woord) |

**Opnamestudio** (oudergedeelte):
- Per klank: tik 🎙️, zeg de klank, hoor terug, opnieuw of bewaren. Bij elke klank een
  **uitspraaktip** in tekst ("kort, met stem, geen *buh*"; "/fff/ blaast, geen *ef*").
- Stilte vooraan/achteraan automatisch weg, volume gelijk getrokken (Web Audio, op het apparaat).
- Gedeeltelijk inspreken mag: per klank opname of terugval. Overzicht toont welke ontbreken.
- `MediaRecorder` + `getUserMedia`, standaard beschikbaar in Safari vanaf iOS 14.5; mime-type via
  `isTypeSupported` (iOS: `audio/mp4`). Opslaan als ArrayBuffer + mime-type in IndexedDB.
- Afspelen van opnames en effecten via Web Audio. Let op: de kernwoorden via Web Speech zijn
  een **tweede kanaal**; met de stil-schakelaar aan kan het ene wel en het andere niet klinken.
  Dit wordt in de iPad-check van fase 2a nagelopen en in het oudergedeelte uitgelegd.
- Opnemen bij voorkeur in de **beginscherm-app** (aparte opslag t.o.v. Safari); dat staat erbij.
- **De app neemt het kind nooit op** en gebruikt geen spraakherkenning.
- Geen export van opnames (opnieuw inspreken duurt ~5 minuten).

**Kernwoord-terugval en klankgroepen**:
- Niet elke klank heeft een goed beginwoord (ng, nk, ch, eu, korte u/e). Dan vraagt de terugval
  naar een klank **achteraan of in het midden** ("ring", "bank") of wordt die klank zonder opname
  niet in klank→letter-opdrachten gebruikt.
- **Klankgelijke letters** (ei/ij, ou/au, g/ch) staan in `graphemes.ts` als klankgroep. Een
  opdracht biedt nooit twee letters uit dezelfde klankgroep als keuze aan. Bij bouwen worden
  woorden met deze letters alleen gebruikt als het juiste teken er al staat (alleen de andere
  letters bouwen), of overgeslagen.

## 6. Letters op het scherm

- Lijkend op de **leesletter** uit school: rechte stok, rond bolletje, geen schreef.
- Voorstel: lettertype **Andika** (SIL Open Font License, gemaakt voor beginnende lezers),
  **zelf meegeleverd** (`woff2`, precached; geen CDN), gesubset op a–z, A–Z en leestekens.
  Vóór de keuze controleren: welke vorm van a/g Andika standaard heeft, of de andere vorm als
  variant bestaat, en of de subset die varianten (OpenType-features) behoudt. De school-vorm van
  a en g is een open vraag.
- Van het lettertype wordt niet geclaimd dat b en d exacte spiegelbeelden zijn; voor b, d, p
  gebruikt de app **eigen SVG-letters** (ook voor overtrekken), en een unit-test controleert dat
  die gespiegeld zijn. Ook **in woorden** (stap 4–5, Bouwplaats, Leesbrug) worden b, d en p als
  deze SVG-letters getekend, zodat het kind overal precies dezelfde vorm ziet (behalve de bewuste tweede lettervorm uit
  §3.3, die ook als SVG wordt gemaakt en op spiegeling getest); de rest van het
  woord staat in het lettertype, op dezelfde maat en basislijn. De ouder-check (§7.3) bevat een
  paar woorden met b/d/p om te zien of het één geheel is.
- Kleine letters standaard; hoofdletters vanaf het thema waarin ze in de basislijn komen, of
  eerder als de ouder dat aanzet.
- Letters ≥ 72 px in opdrachten; lettervakjes in de Bouwplaats ≥ 88 px, ook op iPad mini staand
  (zie BRUIKBAARHEID #3 bij RekenWereld): hooguit 4 vakjes per woord in een rij, anders kleiner
  woord kiezen.

## 7. Architectuur

Zelfde lagen als RekenWereld; afhankelijkheden alleen naar beneden.

```
src/
  main.ts, pwa.ts                     (overgenomen)
  lang/        PUUR – taalkennis
    graphemes.ts     klanken/letters: id ('b','oo','sch'), soort (klinker, medeklinker,
                     tweeteken), spiegelpartner (b↔d, b↔p), klankgroep (ei/ij, ou/au, g/ch)
    curriculum.ts    Lijn 3 per editie: thema → readLetters, spellLetters, structuren, hoofdletters
    lexicon.ts       woorden: { word: 'doos', graphemes: ['d','oo','s'], structure: 'mkm',
                     pure: true, picture: svg-id | emoji }  — groeit per fase mee
    generate.ts      opdrachten uit bekende letters + vaardigheid + niveau; afleiders
                     (spiegelletter, aa/a, één klank anders); volgorde-regels (§3.3)
    skills.ts        vaardigheden en niveaus (enige plek met grenzen)
  missions/    PUUR – plekken, rondes, voorbeelden (demos.ts), kaart
  state/       PUUR – sessie, voortgang, mastery + ADAPTIVE_RULES, b/d-stap, instellingen
  storage/     localStorage (voortgang) + IndexedDB (opnames), eigen sleutels, migraties
  presentation/
    interactions/  knoppen, letters-in-vakjes (nieuw), bed-sorteren (nieuw), overtrekken (nieuw)
    screens/       kaart, missie, resultaat, ouder (editie/thema, opnamestudio, b/d-overzicht)
    audio/         opnames, woorden via spraak, effecten (Web Audio)
    mascot.ts      bever (SVG)
```

### 7.1 Hergebruik uit RekenWereld (kopiëren en aanpassen, geen gedeeld pakket)

| Overnemen (vrijwel zo) | Overnemen en aanpassen | Nieuw |
|---|---|---|
| `vite.config.ts` (woff2 zit al in `globPatterns`), deploy-workflow, `tsconfig`, eslint, `.nvmrc`, `pwa.ts`, `portal.ts`, `speech.ts`, `sound.ts`, `motion.ts`, `dom.ts`, commit-msg-hook, reviewer-agent | `storage/` (sleutels, schema 1), `state/session.ts`, `state/mastery.ts` (`ADAPTIVE_RULES`, `recordOutcome`), `state/guidance.ts` + `missions/demos.ts` (voordoen/hulphand), `interactions/choices.ts`, `texts.ts`, ouderpoort, `e2e/helpers.cjs` | letters-in-vakjes, bed-sorteren, overtrekken (alleen de pointer-mechaniek uit `drag.ts` is herbruikbaar; die is gemaakt voor tellen), opnamestudio, mascotte |

Bekend uit RekenWereld en hier ook zo: Playwright is geen devDependency en de e2e-tests draaien
lokaal, niet in CI (WORKLIST-punt, blijft open).

### 7.2 Opslag naast RekenWereld (zelfde origin)

Beide apps draaien op `hopeisdope.github.io` en delen dus localStorage, IndexedDB, quota en
`persist()`.
- localStorage-sleutels alleen met prefix **`taalwereld:`** (voortgang `taalwereld:v1`);
  IndexedDB-database **`taalwereld`**. Unit-test: geen schrijf- of wisactie raakt een sleutel
  buiten het eigen prefix.
- Reset en wissen raken alleen eigen sleutels en de eigen database; nooit `localStorage.clear()`.
- `SCHEMA_VERSION` begint op 1; `migrate()` weigert data zonder het eigen kenmerk (`app: 'taalwereld'`).
- IndexedDB-versie + `onupgradeneeded` met migratiepad. De IndexedDB-laag blijft dun; unit-tests
  met `fake-indexeddb` (devDependency) of alleen de pure delen.

### 7.3 Woordenlijst (de inhoud)

- Handmatig samengesteld en **per fase uitgebreid** (fase 1: ~25 b/d-woorden; later per plek).
  Elk woord heeft een plaatje dat een kind van 6 **zonder twijfel** met dát woord benoemt. Bij
  twijfel een eigen SVG, of het woord eruit. Emoji zien er op de iPad anders uit dan in de
  test-browser.
- Ouder-check: een screenshot-pagina met alle woorden + plaatjes, en een luistercheck van de
  iPad-stem voor lastige woorden (*ui*, *ei*, *eu*).
- Unit-tests: `graphemes.join('') === word`; klankzuiver waar geëist; structuur klopt met de
  klanken; elk woord is bereikbaar in minstens één thema; geen plaatje dubbel; b/d-woorden volgen
  §3.3. Generator-test: een opdracht biedt nooit twee keuzes uit dezelfde klankgroep aan.
- De ouder-check bevat in elk geval de kernwoord-plaatjes (doos, bal) en de b/d/p-woorden.
- Geen enge, gemene of verwarrende woorden; geen eigennamen.

## 8. Fasen

Elke fase eindigt speelbaar en live; elke commit apart gereviewd (§9).

| Fase | Inhoud | Klaar als |
|---|---|---|
| **0 Skelet** | Infrastructuur uit RekenWereld (§7.1) met eigen opslag (§7.2); startscherm met bever en ▶; CLAUDE.md, WORKLIST, HANDOFF, reviewer, hook. **Eenmalig door de ouder**: *Settings → Pages → Source = GitHub Actions* | `npm run check` groen; Pages-URL laadt; offline start; RekenWereld-voortgang onaangetast (test) |
| **1 b/d-kern** | `graphemes`, `curriculum` (veilige standaard + gekozen editie), ~25 b/d-woorden, b/d-generator met volgorde-regels, b/d-adaptiviteit (de keuze-UI voor editie + thema schoof naar 2a) | unit-tests op §3.3, §3.5, §7.3 |
| **2a Het bed** | Bed-anker, 🛏️-knop, stap 1–3 (tikken/slepen), kernwoord-signaal, opnamestudio voor /b/ /d/ /p/, mini-overzicht b/d voor de ouder, **ouder kiest editie + thema** (verplicht vóór live). Kaart toont alleen het bed | `e2e/nonreading` speelt stap 1–3 zonder tekst; **korte iPad-check** (geluid, opnemen, slepen) |
| **2b** | (Stap 4–5 en minimale paren kwamen al mee in 2a.) Tweede lettervorm, dagelijks rondje, handen-bed, mond | anker bouwt af en komt terug volgens regels (unit + e2e) |
| **2c** | Overtrekken b, d (p) | iPad-check met de vinger |
| **3 Klankenmarkt** | klank → letter, letter → plaatje; opnamestudio voor alle klanken; klankgroepen | speelbaar zonder én met opnames; iPad-check opnemen |
| **4 Bouwplaats** | klanken tellen; woord bouwen met lettertegels (spellingset), spiegelletter als afleider | mkm-woorden van het thema; vakjes ≥ 88 px op iPad mini |
| **5 Leesbrug** | woord → plaatje (leesset), flitsen; mmkm/mkmm vanaf het juiste thema | structuren volgen de thema-instelling (unit) |
| **6 Voortgang & ouder** | overzicht per vaardigheid + b/d (% goed laatste 20, stap, anker); niveau-override; reset; export/import van voortgang (niet van opnames) | ouder ziet in één blik hoe het met b/d gaat |
| **7 Portal + eindcheck** | tegel in `hopeisdope.github.io` (aparte repo, aparte toestemming); handmatige checklist op iPad en iPad mini | tegel werkt; checklist afgevinkt |

**MVP voor het kind = fase 0–2a**: de b/d-hulp staat er dan al, maar alleen stap 1–3 (klank →
één letter, en sorteren mét het anker in beeld). Het zelf ophalen zonder anker (stap 4–5) komt
in 2b, dat **direct na 2a** wordt gebouwd. Fase 3–5 maken er "taal bouwen" van.

De e2e-test van 2a speelt stap 1 → 2 → 3 door de datum een dag vooruit te zetten (regel
"volgende kalenderdag" uit §3.3).

## 9. Werkwijze

- Zelfde regels als RekenWereld: reviewer-agent keurt **elk plan en elke commit** goed
  (`Reviewed-by: reviewer-agent`), `npm run check` + e2e vóór review, commit-msg-hook.
- Ontwikkelen op de werkbranch; naar `main` (= live voor het kind) alleen met toestemming van de
  ouder. Werkt de ouder liever direct op `main` zoals bij RekenWereld, dan komt dat in `CLAUDE.md`.
- Publieke repo: geen naam, foto, stem of andere gegevens van het kind (of de ouder) in code,
  commits, issues of meegeleverde bestanden. Opnames blijven op het apparaat.
- Geen externe netwerkverzoeken (geen CDN, fonts van buiten, analytics).

## 10. Toegankelijkheid en spelregels (uit RekenWereld)

Knoppen ≥ 88×88 CSS-px; slepen altijd met tik-alternatief; `reducedMotion()`; **geen tijdsdruk**
(niets valt of verdwijnt; flitsen: het woord komt terug als het kind wil); geen strafpunten;
altijd ≥ 1 ster; één ding per plaatje; nooit twee opdrachten na elkaar met hetzelfde antwoord —
in de b/d-hoek bepaalt §3.3 wat "hetzelfde antwoord" is (posities bij stap 1–2, volgorde-regel bij
twee keuzes).

## 11. Risico's

| Risico | Aanpak |
|---|---|
| Losse klanken klinken verkeerd via spraaksynthese | opnames door ouder; kernwoord-terugval; nooit letters in gesproken teksten (§5) |
| Ouder spreekt klank met "uh" in | uitspraaktip per klank, terugluisteren |
| Opslag botst met RekenWereld (zelfde origin) | eigen prefix + database, test (§7.2) |
| Opnames/voortgang weg (Safari wist opslag; Safari ↔ beginscherm gescheiden) | spelen en opnemen vanaf beginscherm; `storage.persist()`; voortgangsexport |
| Kind leert patroon (b,d,b,d) i.p.v. letter | volgorde-regel §3.3 + test |
| Plaatje roept ander woord op | gecureerde lijst, ouder-check, eigen SVG, unit-test op unieke plaatjes |
| Klas wijkt af van de editie-volgorde | veilige standaard; ouder kiest editie/thema en losse letters |
| Lettervorm wijkt af van school (a/g) | open vraag; Andika-varianten controleren |
| Anker wordt een kruk | afbouwregels §3.5; 🛏️ blijft opvraagbaar |
| Kind raakt gefrustreerd bij veel b/d | rondjes van 6, één letter tegelijk, altijd ster, stap terug bij < 5/10 |
| Gedrag op echt toestel (opnemen, vinger, geluid) | iPad-checks na 2a, 2c en 3 i.p.v. pas aan het eind |
| Font vergroot de app | subset, ~30–60 kB woff2, precached |

## 12. Bronnen

- Malmberg, *Lijn 3 — Overzichten van alle doelen per thema* (editie 1, 12 thema's): letters
  per thema voor lezen en spellen, woordstructuren, hoofdletters (thema 7), eind-b/-d (thema 7).
  onderwijsvanmorgen.nl/wp-content/uploads/2021/07/Lijn-3-Overzicht-alle-doelen-per-thema-schemas.pdf
- Malmberg, *Lijn 3 — Letters leren* (tien tips; o.a. "laat letters die het kind verwart steeds
  maar één letter kiezen", verschillende lettervormen):
  onderwijsvanmorgen.nl/wp-content/uploads/2021/04/Lijn-3_-Letters-leren.pdf
- aapnootlees.nl/klanken/lijn-3/ en /klanken/lijn-3-editie-1/ (volgorde per editie; nieuwe
  editie alleen van deze bron), /klanken/b/ (b met lippen, d met tong; p = fluister-b).

## 13. Open vragen voor de ouder

1. Welke editie van Lijn 3 gebruikt de school (12 thema's, of instapweek + 8 thema's), en in welk
   thema zit de klas nu? Welke woordstructuren (mmkm, tweelettergrepig) zijn al geweest?
2. Wil je de klanken zelf inspreken in de app (eerst alleen /b/ /d/ /p/, later ± 5 minuten voor
   alle klanken), of eerst alleen met kernwoorden?
3. Hoe zien de a en g in de schoolboekjes eruit, en welke schrijfletter leert de klas?
4. Mascotte: bever goed? Mag het kind de naam kiezen?
5. Direct naar `main` werken zoals bij RekenWereld, of eerst via deze branch?
