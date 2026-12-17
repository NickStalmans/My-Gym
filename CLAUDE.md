# My Gym: projectcontext voor Claude

## Wat dit is
My Gym is een mobiele gym-app (webapp) in de stijl van "GymLog" (een app van een kennis van Nick, die als voorbeeld diende; eigen code en ontwerp). Eigen workouts/schema's, sets loggen met kg en reps, een cyclus van 8 weken met fases, gewichtssuggesties, rusttimer, herstel per spiergroep, voortgang met badges en mijlpalen, lichaamsmetingen met foto's en instellingen. De eigenaar is Nick; hij gebruikt de app op zijn **iPhone in Safari**, vastgezet op zijn beginscherm.

- **Repository:** https://github.com/NickStalmans/My-Gym (branch `main`; hernoemd van `my-gym`)
- **Vaste link (beginscherm):** https://raw.githack.com/NickStalmans/My-Gym/main/index.html (kan enkele minuten achterlopen door cache)
- Vroegere naam: Setlog.

## Werkafspraken
- **Taal:** alle UI-teksten en communicatie in het **Nederlands** (Vlaams).
- **Mobiel eerst:** ontwerp voor een iPhone-scherm (vanaf 360px breed) en test elke wijziging op smal formaat. Klikdoelen minstens 44px, invoervelden minstens 16px (anders zoomt iOS in).
- Houd de app **duidelijk en overzichtelijk**: dat is de belangrijkste wens van Nick.
- **Verhoog bij elke wijziging `APPV`** (onderaan het script, bv. `'2026-12-07b'`): de app vergelijkt bij openen en bij terugkeren naar de app de eigen `APPV` met die van de nieuwste versie (fetch met `no-store`) en herlaadt dan met `?v=<APPV>`. Zo ziet Nick een update na gewoon vernieuwen.
- **Hoofdlink (zodra Nick GitHub Pages aanzet: Settings → Pages → Deploy from a branch → `main` / `(root)`):** https://nickstalmans.github.io/My-Gym/. Let op: localStorage van github.io staat los van raw.githack.com (back-up exporteren/importeren om over te zetten).
- Na elke wijziging: **commit en push naar `main`** (eerst `git fetch` en controleren of er commits van Nick op `origin/main` staan).
- **Geef na elke aanpassing altijd de bijgewerkte Safari-links terug**, onderaan het antwoord:
  - nieuwste versie (meteen actueel): `https://raw.githack.com/NickStalmans/My-Gym/<commit-sha>/index.html`
  - vaste link voor het beginscherm: `https://raw.githack.com/NickStalmans/My-Gym/main/index.html`
  - Gegevens (`localStorage`) horen bij het domein raw.githack.com, dus ze blijven bewaard welke link Nick ook gebruikt.

## Architectuur
- **Eén bestand:** `index.html` met inline CSS en JavaScript (vanilla, geen framework, geen build-stap). Syntaxcontrole: script uitknippen en `node --check`.
- Lettertypes via Google Fonts: **Barlow Condensed** (titels/cijfers) en **Barlow** (tekst).
- Routing via de hash: `#workout` (startpagina Training), `#workout/<id>` (workout van een andere dag invullen), `#actief` / `#actief/<id>` (workout van vandaag), `#voortgang`, `#voeding`, `#lichaam`, `#groep`, `#meer`. Navigatie: 6 tabs (Training, Voortgang, Voeding, Lichaam, Groep, Meer). Navigeren met `go('#...')` of `data-act="nav" data-h="#..."`. Onderaan **5 tabs: Training, Voortgang, Lichaam, Groep, Meer** (tab Actief is weg sinds 2026-12-07 op vraag van Nick). De view `#actief` bestaat nog (workout van vandaag), met een knop ‹ Training; bereikbaar via de kaart Bezig → Verder. De app start altijd op Training.
- Lokaal testen: `python -m http.server` in de repomap (een `file://`- of `data:`-voorbeeld kan geen hash-navigatie of localStorage aan).
- Rendering: template strings plus `innerHTML`. Gebruikerstekst gaat altijd door `esc()`.
- Event delegation: één click-handler met `switch(data-act)`; `data-i` = oefening, `data-j` = set. Invoervelden: `data-s="kg|reps"` (sets), `data-w="name"`, `data-p` (profiel), `#bin` (gewicht/taille), `#plkg` (schijven). Bij typen en −/+ wordt niet opnieuw getekend; `updHead()` werkt samenvatting en voortgang bij.
- **Nooit inzoomen** (2026-12-17): viewport `maximum-scale=1,user-scalable=no`, `*{touch-action:manipulation}` (geen dubbeltik-zoom) en `gesturestart/gesturechange` preventDefault (iOS negeert user-scalable). Invoervelden altijd ≥ 16px.
- **Testen met CDP:** de app-code staat in een blok `{ … }`, dus `const`/`let` (S, QK…) zijn niet bereikbaar via Runtime.evaluate; test door te klikken en lees `localStorage['setlog-v1']`.
- Eigen bottom sheet (`openSheet()` / `closeSheet()` / `confirmSheet()`) voor alle menu's; sluiten door naar beneden te vegen (touch-handlers na `closeSheet`), op de greep te tikken of naast het menu te tikken. **Gebruik geen** `alert()`/`confirm()`/`prompt()`.

- **Welkom** (`ONB`, `onbStart()`): bij de eerste keer openen (geen workouts, geen naam/leeftijd, `S.cfg.onb` niet gezet) een schermvullende vragenlijst: naam, geslacht + leeftijd, lengte + gewicht, soort werk + slaap, **Je doel** (`t:'doel'`: de 4 doelen uit `NG` via `data-act="ngoal"`, zet `S.cfg.nut` én via `trainFromGoal()` het trainingsdoel) + trainingen per week, **Je streefgewicht** (`t:'streef'`, `onbStreef()`: streefgewicht, duur, waarschuwing te snel, kcal per dag; overgeslagen via `onbSkip()` bij Behouden of zonder gegevens), en een slotscherm met BMI + kcal per dag. De doelacties hertekenen via `nutRe()` (onboarding of Meer). Daarna `S.cfg.onb=1`; `onbEnd()` overschrijft een gekozen voedingsdoel niet. Naam (`S.profile.name`) staat in de begroeting ("Goeienavond, Nick").
- **App-icoon:** `icon.svg` (bron) → `icon-180.png` (apple-touch-icon) en `icon-512.png`, gerenderd met headless Chrome. Bij een nieuw ontwerp opnieuw renderen met een `<img>` op vaste pixelgrootte (niet 100vw, dat gaf een fout bijgesneden icoon) en de `?v=` in de apple-touch-icon-link verhogen; iOS cachet het icoon, dus beginschermicoon verwijderen en opnieuw toevoegen.

## Opslag
- **Lokaal:** `localStorage`, sleutel **`setlog-v1`** (bewust niet hernoemd!), met het volledige state-object `S`. Datum laatste back-up: `mygym-backup`.
- **Foto's** (Lichaam) staan in **IndexedDB** (`mygym` / store `photos`, `{id, d, b: Blob}`), verkleind tot max. 1000px JPEG. Ze zitten **niet** in de back-up.
- Pad voor de claude.ai `db`-capability (documenten `profile`, `templates`, `cfg` (= `{c: S.cfg, x: S.custom}`), `w-<id>`); buiten claude.ai alleen lokaal.
- Datum altijd lokaal (`dstr()`), nooit `toISOString()`. Kommagetallen via `num()`.

### Datamodel
```js
S = {
  profile: { sex, age, height, weight, fat, waist, job, jobType, workH, sitH, activeH, sleepH, steps,
             days,            // trainingen per week = weekdoel (weekTarget())
             goal,            // spier|kracht|vet|fit → bepaalt rep-bereik
             notes, weights: [{ d, kg }], waists: [{ d, cm }] },
  templates: [ { id, name, ex: ['Bankdrukken', ...] } ],     // "Mijn workouts" / schema
  workouts: [ { id, tid?, name, start, end?, light?, ex: [{ name, sets: [{ kg, reps, done?, drop? }] }] } ], // nieuwste eerst
  cfg: { theme: 'dark|light|auto', cycle: { on, start: 'YYYY-MM-DD' (maandag van week 1) },
         rest, restC (s, zware oef.), restI (s, isolatie), sound, wake, checkin, bar (kg stang),
         steps: { [oefening]: kg }, goalW: 'opbouwen|behouden|afvallen', wMin, wMax (% per week),
         badges: [behaalde keys] },
  custom: [ { n, m: spiercode, c: zwaar? } ],   // eigen oefeningen
  active: null   // oud, wordt bij laden omgezet
}
```
- kg/reps zijn strings ("62,5"). Een set telt pas mee als kg of reps ingevuld is (`filled()`). `drop` = drop set (telt niet voor records/suggesties). `light` = lichtere dag gekozen bij de check-in. `end` = moment van "Workout afronden".

## Oefeningenbibliotheek
- `EXL`: `[naam, groep (Borst/Rug/Benen/Schouders/Armen/Core), hoofdspier, meewerkende spieren, c|i, stap]`. Spiercodes `MUS`: bo Borst, ru Rug, sc Schouders, bi Biceps, tr Triceps, qu Quadriceps, ha Hamstrings, gl Billen, ku Kuiten, bu Buik. `exInfo(naam)` kijkt ook in `S.custom`. `stepOf()` = eigen stap uit Meer, anders bibliotheek, anders 2,5.
- Oude Nederlandse namen (Bankdrukken, Squat, …) blijven behouden zodat de historiek klopt.

## Logica
- **Seizoen** (vroeger cyclus), lengte instelbaar 4–16 weken in Meer (`S.cfg.cycle.len`, `cLen()`, standaard 8). Fases via `phSplit(L)`: ± ¼ instap, ± ¼ volume, rest overload, laatste week deload. Bij 8 weken, `phaseOf(t)`: week 1–2 Instap (3 sets, 2–3 reps in de tank), 3–4 Volledig volume (3 sets), 5–7 Overload (meer gewicht/reps, isolatie laatste set tot falen), 8 Deload (2 sets, ± 13% lichter). Week schuift op elke maandag; in Meer kies je de huidige week of zet je de cyclus uit.
- **Voorschrift** `rxOf()`: rep-bereik per doel (spier: zwaar 6–10 / licht 10–15; kracht 4–6 / 8–12; fit 10–15), sets volgens fase (lichtere dag −1), rust `restC`/`restI`.
- **Suggestie** `suggOf()` op basis van vorige keer: alle topsets ≥ bovenkant bereik → +stap en onderkant bereik; anders zelfde gewicht, 1 rep meer; deload/lichtere dag → lichter. Placeholders in de setvelden tonen de suggestie; ✓ Klaar vult lege velden ermee.
- **Rusttimer** (pil boven de navigatie): start bij ✓ Klaar, +30 s, Klaar, piep (Web Audio) en trillen aan het einde. Drop set: 60 s.
- **Herstel** `recovery()`: uren sinds laatste training per spier (meewerkend telt 24 u ouder): <48 u herstelt (rood), <72 u bijna (oranje), anders fris (groen).
- **Records** `prEvents()`: zwaarder gewicht dan ooit op een oefening. **Badges** `badges()` (17 stuks), nieuwe badges verschijnen in de samenvatting na "Workout afronden". **Mijlpalen** `MILE` voor hoofdlifts.
- **e1RM:** `kg × (1 + reps / 30)`. **Volume:** `kg × reps`. BMR/TDEE/BMI zoals voorheen (Mifflin-St Jeor).

## Functies per pagina
### Training (`#workout`)
Begroeting als titel ("Goeienavond", geen "Klaar om te trainen?") + weekstreak, cyclusring, weekbalk ma–zo, "x van y trainingen deze week". Zonder schema: kaart Aan de slag. **Vandaag aanbevolen** volgens weekdag (`dayRec()`: ma Push, di Pull, wo Legs, do Upper, vr Lower; weekend: eerste die deze week nog niet gedaan is) met Start en Andere dag, of **Bezig**. Full body bestaat niet meer (wordt bij laden uit `S.templates` verwijderd, `genPlan` maakt geen Full body). **Herstel**-kaart, dan **Andere trainingen**: 5 blokken Push / Pull / Legs / Upper / Lower (`QK`, eigen SVG-icoon met kleurverloop). Tik → `qkGo()`: zoekt de gekoppelde workout in `S.templates` (of maakt hem aan uit `DP['<naam> A']`) en opent altijd de check-in. **Eigen namen** (2026-12-16, wens van Nick): templates hebben een vaste koppeling `t.qk` ('Push'…'Lower'); `qkTpl(k)` zoekt eerst op `qk`, anders (oude data) op naam en zet dan `qk`. `t.name` is vrij: knop **Namen aanpassen** naast de kop → `qkRen()` (5 invoervelden + knop Oefeningen per training → `tplEditor`), `qkRSave()` slaat op en hernoemt ook een lopende workout. `qkN(k)` = getoonde naam (blok, Vandaag aanbevolen). Bij een eigen naam toont het blok de eerste 3 oefeningen i.p.v. de spiergroepen. `dayRec()` herkent gedane trainingen via `w.tid` → `t.qk`. Daarna **Laatste workouts**. Kalender, "+ Voeg workout toe" en "Nieuw schema op maat" staan niet meer op Training (wel nog via Meer).
- **Check-in** (`ckDraw()`): slaap Slecht/Oké/Goed, energie Laag/Oké/Top (gekozen knop rood/oranje/groen), pijn Knie/Onderrug/Schouder/Elleboog/Pols (meerdere, paars) → `w.pain` en een waarschuwing in de workout. Knoppen Start training (groen verloop) en Liever een lichtere dag (blauw als aangeraden).
- **Schema op maat** (`quiz()`, `genPlan()`): doel, dagen (2–6), duur, ervaring, materiaal (gym/dumbbells, `DBMAP`), focus, en vervangen of erbij zetten. Splits: 2 = Full body A/B; 3 = Push/Pull/Legs (beginner: Full body A/B/C); 4 = Upper/Lower A/B; 5 = PPL + Upper/Lower; 6 = PPL A/B. Toepassen zet de cyclus op week 1.
- **Voeg workout toe** (`tplEditor`): naam + oefeningen via eigen suggestielijst `tSug()` (geen `<datalist>`), volgorde aanpassen met ↑.

### Actief (`#actief`) en invulweergave (`loggerHTML()`)
- **Andere trainingen** (5 vaste blokken): tik → check-in. Bovenaan de check-in staat de **datum** (standaard vandaag, `CK.day`); tik erop om een kleine maandkalender open te klappen (`ckCal()`, `ckcal`/`ckmove`/`ckday`) en de workout op een andere dag in te vullen (verleden) of in te plannen (toekomst). Geen aparte Andere dag-knop naast de blokken (wens van Nick 2026-12-10).
- **Weekvolume** op de startpagina: balk "Versla vorige week" (`wkSum()`), zodra er vorige week volume was.
- **Opwarmset:** `start()` zet bij de **eerste oefening** van elke gestarte workout een set `{warm:true}` vóór Set 1 (label Opwarming, advies ± 50% van de eerste set, 10 reps, 60 s rust). `filled()` slaat opwarmsets over, dus ze tellen niet mee in volume, sets, records, setsTxt of "vorige keer"; gebruik `hasVal(s)` om te checken of een set (ook opwarming) ingevuld is.
- **Set vanzelf gedaan** (2026-12-10, wens van Nick: mensen vergeten ✓ Klaar): bij het verlaten van een gewicht- of repsveld (`focusout`, 0,7 s) of 2,5 s na − / + roept `autoSched()` → `autoDone()` aan. Is minstens één veld ingevuld, dan krijgt het andere de grijze waarde (`qOf`/`ssRec`), en zijn kg en reps (bij superset ook kg2/reps2) gevuld → `setDone(w,i,j,true)`: `done`, record-check, rusttimer, volgende oefening. Staat de focus nog in een setveld, dan wordt niet hertekend (toetsenbord blijft open), alleen `.setc.done` en de knop worden bijgewerkt. Een gedane set aanpassen = gewoon in het veld typen, wordt meteen opgeslagen (geen nieuwe timer). ✓ Klaar blijft als reserve (bv. na "Alle sets invullen"); op ✓ Gedaan tikken maakt het ongedaan.
- **Drop set = één blok met meerdere gewichten** (2026-12-10): `{drop:true, kg, reps, dd:[{kg,reps},…]}`; `kg/reps` = 1e gewicht, `dd` = de volgende. + Drop set maakt 3 gewichten (advies `dropRec` en daarna telkens `dropNext()`: ± 20% lichter, bij hulp-oefeningen 20% méér hulp), vooraf ingevuld; alleen reps invullen. Binnen het blok **+ Nog een gewicht lager** (`dropmore`, zet `done` uit) en ✕ per extra gewicht (`dropdel`). Velden hebben `data-k` (0 = 1e gewicht); `gF/sF(s,f,k)` lezen/schrijven. Vanzelf klaar als elk gewicht reps heeft. `setVol()` telt alle drops mee in het volume.
- **Eigen gewicht** (`bw` in `EXL`: Pull-ups, Chin-ups, Dips; `isBW()`): geen gewichtveld maar **Extra (kg)** (`data-s="xk"`); `s.kg` = eigen gewicht (`bwNow()` = laatste weging, bewaard in `s.bw`) + extra. Alleen reps invullen is genoeg (`bwFill()`). Advies in reps / "hang er x kg aan"; record bij eigen gewicht alleen voor meer reps (gewicht schommelt).
- **Hulp pull-ups** (`as`, `isAS()`): machine met tegengewicht; **minder kg = beter**. Advies verlaagt de hulp, record = minder hulp dan ooit (`minBefore`) of meer reps met evenveel of minder hulp; geen stilstandkaart en geen geschat maximum; volume = (lichaamsgewicht − hulp) × reps. Label "Hulp (kg)".
- **Oefening open (2026-12-10, wens van Nick):** geen voorschriftregel (sets × reps · reps in de tank · rust) en geen grijze uitlegteksten (eigen gewicht, hulpgewicht, "vul gewicht en reps in") en geen "doel x–y" onder de sets; wel Vorige keer en het advies Vandaag.
- **Opstarten altijd op Training** (2026-12-10): bij een nieuwe sessie (`sessionStorage` `mygym-open` leeg: app afgesloten, gsm herstart) wordt de hash `#workout` (behalve `#groep/CODE`-uitnodigingen); een lopende workout blijft bewaard en staat als **Bezig → Verder** op Training. Update-herlaad houdt de huidige pagina.
- **Automatisch afronden:** `saveWorkout()` zet `w.last` bij elke wijziging; `autoFinish()` (bij opstarten, elke minuut en bij terugkeren naar de app) rondt een workout met ingevulde sets af als er 30 min (`IDLE`) niets meer gewijzigd is: `w.end = w.last`, `w.auto = true`, feedbericht naar de groep, toast. Daarna nog aan te passen via Vandaag gedaan → Aanpassen.
- **Workout verwijderen** (`delw`) gaat altijd terug naar Training (ook als er vandaag nog een andere workout is).
- **Altijd 3 sets** per oefening (`rxOf` sets=3, ook in instap/deload/lichtere dag; die worden lichter, niet korter; `newSets` min. 3).
- **Placeholder per set** (`qOf()`): elke set toont het gewicht en de reps van **dezelfde set de vorige keer** (zonder drop/opwarmsets), niet overal het hoogste of het advies. Het advies blijft in de regel "Vandaag: …"; alleen zonder vorige keer valt de placeholder terug op het advies.
- **Opmerking per oefening** (2026-12-16): chip **+ Opmerking** naast Uitleg → `noteSheet(naam)` (textarea, Opslaan/Verwijderen, `exnsave`). Bewaard **per oefeningnaam** in `S.cfg.exn={naam:tekst}`, dus zichtbaar bij elke workout met die oefening. Met opmerking: gestreept kaartje `.exnote` met potloodicoon boven de chips (tik = aanpassen), chip verdwijnt.
- **Uitleg** (chip in de oefening, `tipSheet()`): spieren + 3 tips uit `TIPS` (alle 65 oefeningen uit `EXL`), anders algemene tips `TIPG` per type.
- **Stilstand** (`plateau(w,e)`): als de beste set (max van gewicht en geschat max) van de laatste 3 keer niet hoger is dan 3 keer geleden → kaartje "Al 3 keer geen vooruitgang" met tip.
- **Records** (`prCheck()`): 1) zwaarder gewicht, 2) hoger **geschat maximum** (`e1()` = Epley kg×(1+reps/30), alleen sets ≤ 12 reps), 3) meer reps op hetzelfde of zwaarder gewicht. Eén viering per set. `exSets(w,naam)` geeft alle sets van een oefening, ook als deel B van een superset (telt mee in volume, Progressie en records).
- **Sets toevoegen** onderaan elke oefening (rij `.addrow`): **+ Set**, **+ Drop set** (`{drop:true}`, advies via `dropRec(w,e,j)`: ± 20% lichter dan de set ervoor, afgerond op de stapgrootte; gebruikt ook het voorgestelde gewicht als de set ervoor nog leeg is), **+ Superset** (`ssSheet()` → kies een oefening uit de workout of zoek er een via `picker({mode:'ss'})`; set `{kg,reps,ss:naam,kg2,reps2}`, deel B krijgt advies via `ssRec()` uit vandaag of de vorige keer). Supersetdeel B telt niet mee in volume/records. Drop sets tellen niet als record.
- **Viering** (`celebrate()`, overlay `#cel` met confetti, trilt, sluit na 4,5 s): bij een nieuw record (gewicht > vorige beste), bij **vorige week verslagen** (volume, 1× per week, `cfg.wkBeat`), en bij de eerste opening van een **nieuwe week** (`wkMotiv()`, `cfg.wkSeen`): cijfers van vorige week + uitdaging om het beter te doen.
- Start vandaag → **check-in** (slaap/energie, optie "lichtere dag"; uit te zetten in Meer) → workout met per oefening sets volgens de fase.
- Kop: naam, datum, "Week x van 8 · fase", voortgang "x van y sets ingevuld". Oefeningen als accordeon (één open).
- Open oefening: voorschrift (sets × reps · reps in de tank · rust), vorige keer, **Vandaag: suggestie**, hulpknoppen **Wissel** (alternatieven met dezelfde hoofdspier, optioneel ook in het schema), **Schijven** (calculator per kant, stang 20/15/10/geen), **+ Drop set** (−20%), **Bezet? Later doen** (naar achteren). "Alle sets invullen zoals voorgesteld". Setkaarten met − / + (kg per stapgrootte) en ✓ Klaar (start rusttimer; laatste set → volgende oefening opent). Nieuw record → melding. Knop Opwarmen is weg (2026-12-10): de opwarmset staat nu bij de eerste oefening.
- **Workout afronden**: samenvatting met sets, volume, oefeningen, duur, nieuwe records en nieuwe badges.
- **Badges (2026-12-11, uitdagend, wens van Nick: niet te makkelijk, 10–15 tegelijk zichtbaar):** `bdAll()` toont per reeks alleen de **eerstvolgende** niet-geclaimde badge (`tier()` met `break`). Reeksen: **Reeks** `goalRun()` (langste reeks weken met ≥ weekdoel, rustpasweken tellen mee) g4/g12/g26/g52 (60/150/300/600); **Kracht** 3 (doel kracht 4) meest gedane oefeningen, doel in `cfg.bt[naam]={g,b,bw}`, punten 25 + (g/b−1)·400 (eigen gewicht 25 + 10 per extra rep); **Records** pr10/25/50; **Trainingen** t25/50/100/250; **Volume** v100k/v1m; **Doel** (≥ 2 wegingen): afvallen kgl2/5/10, bijkomen/spieren kgg2/4, behouden stab8, doelgewicht `tgw|<doel>` (300); **Voeding** kc10/kc30 alleen als ≥ 5 dagen gelogd. **3 weekbadges** (sleutel `w|<maandag>|id`, elke maandag nieuw, doelen via `wg()`): Een tandje bij (`extra`, 40), Sterke week (`vol`, 35), en Op koers (`koers`, 30, alleen als je voeding logt) of Weekrecord (`rec`, 30).
  Badgekaart (`bdHTML()`): **Klaar om te ontgrendelen** → **Deze week** → **Jouw doelen** → **Behaald (n)**: alles wat geclaimd is (ook weekbadges, met "· week van …"), nieuwste eerst, 6 zichtbaar + `bdmore` "Alles tonen" (`bdMore`). Ontgrendelen: tik → schudanimatie → `celebrate()` met "+X punten" → na sluiten `flyPts(p)`: een pil `.pfly` (ster + "+X") vliegt van het midden naar de puntenteller `#ptsh` rechtsboven (scrolt eerst naar boven), daarna telt `ptsAnim()` op. Bij `prefers-reduced-motion` alleen optellen. Opslag `cfg.bdg={key:{t,p,n,d}}`, `cfg.pts`; `newBadges()` voor de groepsfeed (`cfg.badges`). Eerder verdiende punten/badges blijven staan.
- **Punten besteden** (2026-12-10): tik op de puntenteller bovenaan → `ptsSheet()`: saldo (`cfg.pts`), **level** uit alle ooit verdiende punten (`cfg.ptsTot`, `LV`/`lvOf()`: Beginner 0, Op dreef 100, Fanatiek 300, Sterk 700, Beest 1500, Legende 3000; uitgeven verlaagt het level niet), knop naar badges, **thema's** (`THEMES`, oranje gratis, blauw/groen 200, paars/roze 300, goud 600; `cfg.themes` gekocht, `cfg.acc` actief, `applyAccent()` zet `--g0/--g1/--g2/--rgb/--acc/--grad/--accs/--acct` en wordt vanuit `applyTheme()` aangeroepen; CSS-gloed gebruikt `rgba(var(--rgb),…)`, nooit meer vaste oranje rgba), **rustpas** (150 pt, max. 3, `cfg.pass`; `passCheck()` bij opstarten vult gemiste weken tussen nu en je laatste trainingsweek op met `cfg.passW` als je genoeg passen hebt; `curStreak`/`maxStreak` tellen `passW` mee), **eigen beloningen** (`cfg.rw=[{id,n,p,got}]`, toevoegen/verwijderen/inwisselen met bevestiging en viering). `spend(p)` haalt van het saldo af.
- **Groep:** `syncMe()` stuurt `pts` (= ptsTot); achter elke naam een levelchip (`.lvp`); bij een lange naam wordt de naam afgekapt (`.nmr`), het level blijft zichtbaar. Geen tab Punten in het klassement (te druk, wens van Nick).

### Voortgang (`#voortgang`)
Tabs **Overzicht** / **Kalender** (`pTab`). Overzicht: tegels, seizoenkaart, knop **Weekrapport** (`wkRepSheet()`: datums van deze week, weekbalk, tegels trainingen/sets/volume met verschil t.o.v. vorige week, persoonlijke records van deze week), knop **Progressie** (`prgSheet(workout, oefening)`: kies workout → oefening → grafiek met het gemiddelde gewicht van de sets per dag (`prgDays()`, geen dropsets, kg > 0), datum onder elk punt en waarde erboven via `pts.v` in `chart()`), badges, persoonlijke records. Mijlpalen, Kracht per oefening, Volume per week en Sets per spiergroep zijn weg (2026-12-07). Kalender (`pCalHTML()`): maand met trainingsdagen, gekozen dag toont enkel de workoutnaam (tik → sheet met details via `wDetHTML()` en knop Openen of aanpassen), en **Historiek** per maand. `data-act="pcal" data-d` opent de kalender op een dag.
- **Workout afronden** (`finish()`): zet `w.end`, gaat naar Training en toont de samenvatting. Afgeronde workouts tellen niet meer als Bezig; de startpagina toont dan **Vandaag gedaan ✓** (Bekijk in kalender / Aanpassen).

### Lichaam (`#lichaam`)
- Gewicht, Taille en Foto's hebben een **datumregel** (`bCalHTML()`); tik erop om de maandkalender open te klappen (`bCalOpen`, `bDay`/`bM`), tik op een dag om een meting of foto voor die datum in te vullen of te bekijken; geen toekomstige dagen. Foto's: foto's van de gekozen dag + lijst **Alle datums**. Het profielformulier ("Je gegevens") staat niet meer hier maar in **Meer → Je gegevens** (`mPage='gegevens'`, `profHTML()`).
Tabs **Gewicht / Taille / Foto's**. Gewicht: − / + en opslaan voor vandaag, weekgemiddelde en verschil met vorige week, **tempo** (lineaire regressie over 14 dagen, min. 5 metingen) t.o.v. het doel uit Meer, grafiek van 12 weken weekgemiddelden, metingen. Taille idem. Foto's: toevoegen, raster, bekijken en verwijderen. Daaronder BMI/BMR/TDEE en het profielformulier.

### Groep (`#groep`, `#groep/<CODE>` = uitnodiging)
- Werkt via **Firebase** (Firestore + anonieme aanmelding, compat-SDK 10.12.2 dynamisch geladen via `FB.init()`). `FB_CONFIG` bovenaan het online-blok = webconfiguratie van Nicks project **`my-gym-2ed16`** (ingevuld 2026-12-07, Spark-plan, Firestore-locatie standaard); `null` → tab toont "nog niet gekoppeld" en de duoknop is verborgen.
- **Lokaal testen zonder Firebase:** `http://localhost:8765/?mock` gebruikt `mockDB()` (localStorage `fbmock`, zelfde interface als `realDB()`: get/set/update/del/add/listenDoc/listenCol).
- Eerst naam + kleur (`S.cfg.me = {name, col}`, avatar met initialen). Dan groep maken (6-tekencode) of meedoen met code/link. `S.cfg.groups = [{code, name}]`, `S.cfg.gsel` = gekozen groep.
- Klassement **deze week** (Trainingen / **Uren** / Volume; uren = som van `wMins(w)` in minuten, veld `u` in `wk`, getoond met `fmtU()`; leden met een oude app-versie tonen 0), winnaar van vorige week, uitnodigen (deelmenu met link naar de vaste link + `#groep/CODE`), activiteit (feed bij "Workout afronden", aanmoedigen met een vuist; toont de laatste 3, knop "Meer tonen (n)" / "Minder tonen" via `gfeed`/`gFeedAll`), groep verlaten.
- **Porren** (2026-12-10): knop **Por** naast elk ander lid in het klassement (`poke(id)`). Schrijft een feed-item `{uid,name,col,t,to,toName,txt:'',ch:[]}` in `groups/{code}/feed` (geen extra Firestore-regel nodig); max. 1 keer per 3 uur per vriend (`cfg.pokes={uid:t}`, daarna knop "Gepord"). Ontvangen: `pokeListen()` (bij opstarten en in Groep) luistert op de feed van elke groep; items met `to===FB.uid` nieuwer dan `cfg.pokeSeen` (max. 3 dagen oud) → `pokeShow()`: sheet "Nick port je!" met weekstand en Start een training (`pokego`), of een toast als je midden in een workout zit of een ander menu open hebt. In de feed: "port Lisa / port jou: tijd om te sporten!". **Geen echte pushmelding op het vergrendelscherm**: dat vraagt Web Push met een server (Firebase Blaze + Cloud Function); de melding verschijnt zodra de vriend de app opent of als die openstaat.
- `syncMe()` (na elke `saveWorkout`) schrijft `groups/{code}/members/{uid}` = `{name, col, goal, streak, wk: {'YYYY-MM-DD' (maandag): {n, s, u, v}}, upd}` voor deze en vorige week.
- **Samen trainen (duo):** 4-cijfercode, `duos/{code}` = `{t, a: stat, b: stat}` met stat `{uid, name, col, w, ex, d, n, left, upd}`. Balk bovenaan de workout van vandaag toont de oefening en sets van je maat live; melding als die een set afrondt. `S.cfg.duo = {code, role, day}` vervalt de volgende dag.
- **Uitdaging van de week** (`chalHTML()`, kaart onder het klassement): wisselt elke week uit `CHAL` (persoonlijk doel met balk per lid, of samen-doel met één balk), op basis van de bestaande `wk`-cijfers van de leden.
- Firestore-regels (in de Firebase-console):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /groups/{g} {
      allow read, create, update: if request.auth != null;
      match /members/{uid} { allow read: if request.auth != null; allow write: if request.auth.uid == uid; }
      match /feed/{id} { allow read, create, update: if request.auth != null; allow delete: if request.auth.uid == resource.data.uid; }
    }
    match /duos/{c} { allow read, write: if request.auth != null; }
    match /backups/{c} { allow read, write: if request.auth != null;
      match /p/{i} { allow read, write: if request.auth != null; } }
  }
}
```

### Voeding (`#voeding`)
Voedingsdagboek (`renderFood()`): dag kiezen (‹ ›, niet in de toekomst), ring met kcal over/te veel, doel/gegeten, balken eiwit/koolhydraten/vet, kaart **Beweging & tip** (geschat trainingsverbruik `trainKcal()` en cardio-tip: minuten wandelen/fietsen om een overschot goed te maken, of eettip bij bijkomen), maaltijden Ontbijt/Lunch/Avondeten/Tussendoor. Toevoegen (`fSheet()`): zoeken in recent (`S.foods`, max 60), ingebouwde basislijst `FOODDB` (per 100 g + portie) en online **Open Food Facts**; **barcode scannen** met html5-qrcode (unpkg, achtercamera, stopt in `closeSheet()` via `scanStop()`) of barcode typen; zelf ingeven. Hoeveelheid in gram (`fAmt()`). Opslag `S.food={'JJJJ-MM-DD':[{id,m,n,g,k,p,c,f}]}`, alleen lokaal (niet in Firebase), wel in de back-up. Op de startpagina staat een kaartje met kcal vandaag zodra een voedingsdoel is ingesteld.

**Voeding uitgebreid (2026-12-17, wens van Nick):**
- **Zoeken online:** `offFind()` gebruikt de snelle Open Food Facts-zoekdienst `search.openfoodfacts.org` (CORS ok) met twee zoekopdrachten tegelijk: eerst producten uit België/Nederland (`countries:"en:belgium" OR countries:"en:netherlands"`), dan wereldwijd; zonder resultaat valt hij terug op `cgi/search.pl`. Sectie heet "Producten uit de winkel". `offMap()` kiest de naam nl → standaard → fr, merk zonder `xx:`-prefix, kcal ook uit kJ.
- **Barcode** (`fCode`): eerst eigen producten/favorieten/recent (`code`), dan OFF v2 met varianten (UPC-A 12 cijfers ↔ EAN-13 met voorloopnul). Niet gevonden → `fMan(code)`; het product wordt bewaard in **`S.myFoods`** (met barcode), zodat de volgende scan het meteen vindt. Sectie "Mijn producten" in het zoekmenu.
- **Basisvoeding** `FOODDB` + `FOODDB2` (± 280 algemene producten, ook Belgisch: choco, speculoos, stoofvlees, frikandel, vol-au-vent…). Zoeken zonder accenten en op alle woorden (`nrm()`, `fMatch()`).
- **Favorieten** (`S.favs`, sleutel = naam): subtiel hartje (`.fav`, `heartB()`, `ffav` → `fFav(src,i)`) achter elk product in het zoekmenu, in de productkaart (`fAmt`) en achter elk item van de dag. Sectie **Favorieten** bovenaan het toevoegmenu.
- **Recepten** (`S.recipes=[{id,n,notes,por,items:[{n,g,k,p,c,f}]}]`): kaart **Mijn recepten** onderaan Voeding (`rcHTML()`), editor `rcOpen()/rcDraw()` (state `RCP`; let op: `RC` is al de rusttimer-cirkel) met naam, ingrediënten via het gewone zoekmenu in recept-modus (`fMode='rc'`, knop ‹ Recept), gram per ingrediënt (`data-rc`), porties −/+, macro's per portie en notities. In het toevoegmenu staan recepten onder "Mijn recepten" (`rcpick` → `rcFood()`: één item met de receptnaam, portie = totaal/porties, notities zichtbaar). "Bewaar als recept" (vanaf 2 items in een maaltijd) maakt een recept. Oude `S.meals` worden bij laden omgezet naar recepten (`fixFood()`).

**Voeding extra:** kaart **Water** (glazen van 250 ml, doel ± 33 ml per kg, `S.water={dag:ml}`); per maaltijd **Zelfde als gisteren** (als de maaltijd leeg is en gisteren niet); **Bewaar als maaltijd** (vanaf 2 items) → `S.meals=[{id,n,items}]`, bovenaan in het toevoegmenu onder "Mijn maaltijden". **Gemeten verbruik** (`measured()`: min. 7 dagen met > 300 kcal gelogd in de laatste 14 dagen + `tempo()`): verbruik = gemiddeld gegeten − tempo·7700/7; knop "Pas mijn doel aan" zet `cfg.nut.tdee` (nutT gebruikt die dan i.p.v. de formule), "Terug naar berekening" wist hem.

### Meer (`#meer`)
**Opgeruimd (2026-12-10, wens van Nick):** één doel: de sectie heet **Je doel** (`nutHTML()`) en bepaalt zowel voeding als training. `trainFromGoal()` zet `S.profile.goal` (af→vet, bij/spier→spier, beh→fit of kracht blijft kracht); onboarding/schema-vragenlijst zetten via `goalFromTrain()` het voedingsdoel (`T2N`). Geen doelkeuze meer bij Schema of in Je gegevens. Je resultaten toont alleen BMI en eiwit/vetvrije massa (verbruik staat bij Je doel). Voortgang zonder seizoenkaart en zonder Persoonlijke records (zit in Progressie/Weekrapport); de seizoenring op de startpagina is niet meer klikbaar. Startpagina toont 3 laatste workouts + "Alles bekijken in de kalender". Back-up als bestand zit ingeklapt onder "Andere opties".
Stijl (licht/donker/auto), schema (op maat, standaard, aanpassen), doel en trainingen per week, **Voeding & doel** (`nutHTML()`, sinds 2026-12-08 in plaats van Je plan (seizoen) en Doel lichaamsgewicht): doel afvallen/behouden/bijkomen/spieren opbouwen, streefgewicht, tempo kg/week of duur in weken (houden elkaar in evenwicht; met − / + of door op het getal te tikken en het in te typen, `data-nut`), einddatum, **oranje waarschuwing** als het tempo te snel is (afvallen > 1% lichaamsgewicht/week, bijkomen > 0,75%, spieren > 0,5%), kcal per dag = verbruik (`energy()`, Mifflin-St Jeor × activiteit) ± tempo·7700/7 met minimum 1500 (man) / 1200 (vrouw), eiwit/koolhydraten/vet. Opslag `S.cfg.nut={goal,target,rate}`; `nutSync()` zet `goalW`, `wMin`, `wMax` voor het tempo in Lichaam. Seizoenlengte is daardoor niet meer instelbaar in Meer (standaard 8 weken), training (rusttimer, geluid + test, scherm aan via Wake Lock, check-in, rusttijden, stang), eigen oefeningen (met spiergroep), stapgrootte per oefening, **back-up** (export/import JSON, `v:2`, met `cfg` en `custom`), uitleg beginscherm.

### Back-up, offline en herinneringen (2026-12-10)
- **Offline:** `sw.js` (service worker, alleen op https geregistreerd) bewaart de app, iconen en Google Fonts; eigen bestanden eerst van het netwerk (na 3,5 s of offline uit de cache), de update-check `?u=` en Firebase/Open Food Facts altijd rechtstreeks. `manifest.json` voor het beginscherm. Bij een nieuwe cache-opbouw de naam `mygym-vN` in `sw.js` verhogen (nu v2; eigen bestanden worden met `cache:'no-cache'` opgehaald zodat Safari geen oude index.html uit de HTTP-cache toont).
- **Cloud-back-up** (Meer → Back-up): `cfg.bk={code,on}` met een geheime herstelcode van 12 tekens (`bkOn()`, getoond als XXXX-XXXX-XXXX). `cache()` roept `bkSoon()` aan → na 15 s `bkPush()`: JSON van `S` in stukken van 700 kB naar `backups/{code}/p/{i}` + meta `backups/{code}` `{n,upd,w}`; ook bij het verlaten van de app. Laatste tijd in localStorage `mygym-cloud` (niet in S, anders lus). Terugzetten met code: `bkGet()` → `applyData()` (gedeeld met bestand-import). Foto's zitten er niet in. Vereist de Firestore-regel voor `backups` hierboven.
- **Herinneringen** (Meer, `remHTML()`): dagen + uur (`cfg.rem={days,time}`) → `remIcs()` opent een `.ics` (data-URL, wekelijks herhalend, melding 30 min op voorhand) die iOS in de Agenda zet. Geen pushmeldingen (dat vraagt een server).
- **Foto's vergelijken** (Lichaam → Foto's, vanaf 2 datums): `phCmp(a,b)` toont twee foto's naast elkaar met datumkeuze.

## Ontwerp
- **Eén kleur (2026-12-07, wens van Nick):** alles in oranje (`--grad` #ffa54d → #ff6a2b → #f0501a, `--acc` #ff6a2b). Geen roze/blauw/groen/paars meer: blokjes Push/Pull/…, check-in, afgevinkte sets, schakelaars en herstelbolletjes (vol = fris, half = bijna, open = herstelt) gebruiken de accentkleur. Alleen `--bad` (rood) voor verwijderen; ledenkleuren in Groep blijven vrij.
- **Effecten** (override-blok onderaan de CSS): ronde kaarten (28px) met zachte schaduw, veerkrachtig indrukken (`--ease`), glans over grote hoofdknoppen, zwevende navigatie met actieve pil, sheets die omhoog glijden met blur, toast met pop, blokken die binnenschuiven bij het wisselen van tab (`.view.enter`, gezet in `view()`). `prefers-reduced-motion` zet alles uit.
- Donker thema standaard (`--bg` #10131a, warme gloed bovenaan) en een **licht thema** via `:root[data-theme=light]` (`applyTheme()`); kleuren altijd via CSS-variabelen (`--card`, `--card2`, `--ink`, `--mute`, `--line`, `--field`, `--pm`, `--hero`, `--acct` accenttekst, `--ok`, `--warn`, `--bad`).
- `--grad` (oranje → roze) voor actieknoppen; setknoppen discreet grijs. Afronding: knoppen 14–18px, chips 999px, kaarten 22px.
- Safe areas en `prefers-reduced-motion`. Geen emoji als iconen: inline SVG.

## Ontwikkelomgeving (Windows-pc van Nick)
- Git in `C:\Program Files\Git\cmd`, aangemeld via Git Credential Manager. Commits als `NickStalmans <NickStalmans@users.noreply.github.com>`. Node staat op `C:\Program Files\nodejs`.

## Bekende beperkingen
- Gegevens alleen op het toestel (back-up is handmatig; foto's zitten er niet in).
- Geen offline-modus/app-icoon (nog geen PWA).
- Rustmelding werkt alleen met de app open (geen pushmeldingen).

## Ideeën / volgende stappen
1. Groep en Samen trainen zijn gekoppeld aan Firebase `my-gym-2ed16`; nog testen met echte vrienden op iPhone.
2. **PWA:** `manifest.json`, `apple-touch-icon`, service worker (offline).
3. Supersets (A1/A2), spierfeedback na de training, focusmodus.
4. Notities per workout (per oefening bestaat sinds 2026-12-16).
