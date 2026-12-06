# My Gym: projectcontext voor Claude

## Wat dit is
My Gym is een mobiele gym-app (webapp) om workouts te loggen: eigen workouts (bv. Push, Pull, Legs) met oefeningen, en per dag de sets met kg en reps (geen RIR meer). Daarnaast een voortgangspagina en een pagina met lichaamsgegevens. De eigenaar is Nick; hij gebruikt de app op zijn **iPhone in Safari**, vastgezet op zijn beginscherm.

- **Repository:** https://github.com/NickStalmans/My-Gym (branch `main`; hernoemd van `my-gym`)
- **Vaste link (beginscherm):** https://raw.githack.com/NickStalmans/My-Gym/main/index.html (kan enkele minuten achterlopen door cache)
- **GitHub Pages (nog niet ingeschakeld):** https://nickstalmans.github.io/My-Gym/. Aanzetten via Settings → Pages → branch `main`, `/ (root)`.
- Vroegere naam: Setlog. Er bestaat ook een oude claude.ai-artifactversie; deze repository is de hoofdversie.

## Werkafspraken
- **Taal:** alle UI-teksten en communicatie in het **Nederlands** (Vlaams).
- **Mobiel eerst:** ontwerp voor een iPhone-scherm (vanaf 360px breed) en test elke wijziging op smal formaat. Klikdoelen minstens 44px, invoervelden minstens 16px (anders zoomt iOS in).
- Houd de app **duidelijk en overzichtelijk**: dat is de belangrijkste wens van Nick.
- Na elke wijziging: **commit en push naar `main`**.
- **Geef na elke aanpassing altijd de bijgewerkte Safari-links terug**, onderaan het antwoord:
  - nieuwste versie (meteen actueel): `https://raw.githack.com/NickStalmans/My-Gym/<commit-sha>/index.html`
  - vaste link voor het beginscherm: `https://raw.githack.com/NickStalmans/My-Gym/main/index.html`
  - Gegevens (`localStorage`) horen bij het domein raw.githack.com, dus ze blijven bewaard welke link Nick ook gebruikt.

## Architectuur
- **Eén bestand:** `index.html` met inline CSS en JavaScript (vanilla, geen framework, geen build-stap).
- Lettertypes via Google Fonts: **Barlow Condensed** (titels/cijfers) en **Barlow** (tekst).
- Routing via de hash: `#workout` (lijst), `#workout/<id>` (een workout van een andere dag invullen), `#actief` / `#actief/<id>` (workout van vandaag), `#voortgang`, `#lichaam`. Zo werken de terugknop en de veegbeweging van Safari. Navigeren in de code met `go('#...')` of een knop met `data-act="nav" data-h="#..."`. Onderaan een vaste navigatiebalk met **4 tabs: Workouts, Actief, Voortgang, Lichaam**. De tab Actief krijgt een rood bolletje (`.live`) als er vandaag een workout is. Opent de app zonder hash en is er vandaag een workout, dan start ze op `#actief`.
- Lokaal testen: `python -m http.server` in de repomap (een `file://`- of `data:`-voorbeeld kan geen hash-navigatie aan).
- Rendering: template strings plus `innerHTML`. Gebruikerstekst gaat altijd door `esc()`.
- Event delegation: knoppen hebben `data-act="..."` (met `data-i` = oefening, `data-j` = set); invoervelden `data-s="kg|reps"` + `data-i` + `data-j` (sets), `data-w="name"` (workoutnaam) of `data-p` (profiel). Bij typen en −/+ wordt niet opnieuw getekend (toetsenbord blijft open); `updHead()` werkt alleen de samenvatting en voortgangsbalk bij.
- Eigen bottom sheet (`#ov` / `#sh`, via `openSheet()` / `closeSheet()` / `confirmSheet()`) voor alle menu's en bevestigingen. **Gebruik geen** `alert()`/`confirm()`/`prompt()`.

## Opslag
- **Lokaal:** `localStorage`, sleutel **`setlog-v1`** (bewust niet hernoemd, anders is Nicks data weg), met het volledige state-object `S`. Gegevens staan alleen op het toestel.
- De code heeft ook een pad voor de claude.ai `db`-capability (`claude.use('db')`, documenten onder `data/users/<id>/`: `profile`, `templates`, `w-<id>`). Buiten claude.ai bestaat `window.claude` niet en wordt alleen lokaal opgeslagen. Er is geen zichtbare statusindicator meer.
- Datum altijd lokaal (`dstr(new Date())`), nooit `toISOString()`. Kommagetallen via `num()` (vervangt `,` door `.`).

### Datamodel
```js
S = {
  profile: {
    sex, age, height, weight, fat, waist,              // lichaam
    job, jobType, workH, sitH, activeH, sleepH, steps,  // dag (jobType: zittend|gemengd|staand|zwaar)
    days, goal, notes,                                  // training (goal: spier|kracht|vet|fit)
    weights: [{ d: 'YYYY-MM-DD', kg }]                  // gewichtslog, 1 per dag
  },
  templates: [ { id, name, ex: ['Bankdrukken', 'Dips', ...] } ],   // "Mijn workouts"
  workouts: [ // gesorteerd op start, nieuwste eerst (sortW())
    { id, tid?, name, start, ex: [{ name, sets: [{ kg, reps, done? }] }] }   // done = afgevinkt met ✓
  ],
  active: null   // niet meer gebruikt; een oude lopende workout wordt bij het laden omgezet naar een gewone workout
}
```
- Waarden van kg/reps zijn strings (zoals ingetypt of via −/+; kg met komma, bv. "62,5"); omzetten met `num()`. Oude data kan nog een veld `rir` hebben: dat wordt genegeerd.
- Een set telt pas mee als kg of reps ingevuld is (`filled()`): lege sets tellen niet voor "vorige keer", volume, grafieken en records.
- `start` is een timestamp op de gekozen dag (met het huidige uur), zodat een workout op een vroegere datum gelogd kan worden.
- Er is geen "lopende workout" meer: een workout toevoegen aan een dag maakt meteen een item in `workouts`; alles wordt automatisch opgeslagen bij elke wijziging.

## Functies per pagina
### Workouts (`#workout`)
- Van boven naar onder:
  1. Kaart "Klaar om te trainen?" met **één knop "+ Voeg workout toe"**.
  2. **Mijn workouts** (alleen zichtbaar als er templates zijn): per workout naam, aantal oefeningen, "vorige keer", de oefeningen, een potlood (bewerken) en de knoppen **Start vandaag** en **Andere dag** (sheet met Vandaag, Gisteren, de 5 dagen daarvoor en een datumkiezer, niet in de toekomst).
  3. **Kalender** (maandweergave, week start op maandag): dagen met een workout zijn gemarkeerd. Tik op een dag: je ziet alleen de naam en datum van de workouts van die dag (tik om te openen) en "+ Workout toevoegen op …" (kies een van je workouts).
  4. **Laatste workouts**: korte lijst (laatste 10) met alleen naam en datum (workouts van vandaag met label "Actief"); tik om te openen. Geen oefeningen of gewichten in deze lijsten.
- **Voeg workout toe** (`tplEditor`, 2 stappen in een sheet):
  1. Naam ingeven of een suggestie kiezen: Push, Pull, Legs, Armen en schouders, Chest en back (`SUG`). Knop **"Voeg oefeningen toe"**.
  2. Oefeningen toevoegen: typen + Toevoegen, of een **eigen suggestielijst** (`tSug()`, geen `<datalist>`: die werkte niet betrouwbaar op iOS): tijdens het typen zoekresultaten, anders chips per spiergroep (Eigen, Borst, Rug, …). Tik op een chip om toe te voegen of (✓) weer weg te halen. "Workout opslaan" zonder oefeningen toont een melding en de lijst blijft bruikbaar. Half getypte tekst wordt bij opslaan niet als oefening toegevoegd (alleen een exacte naam of een nieuwe naam zonder suggesties).
- **Workout starten** (`start()`): maakt de workout meteen aan (per oefening evenveel lege sets als vorige keer, anders 3). Voor **vandaag** → tab **Actief** (bestaat dezelfde workout vandaag al, dan wordt die geopend in plaats van een dubbele te maken). Voor een **andere dag** → `#workout/<id>` met dezelfde invulweergave.

### Actief (`#actief`)
- Zonder workout vandaag: "Nog geen workout voor vandaag" met je workouts als knoppen om meteen te starten (of "+ Voeg workout toe" als je er nog geen hebt).
- Met workout vandaag (bij meerdere: chips bovenaan om te wisselen): de **invulweergave** (`loggerHTML()`, ook gebruikt in `#workout/<id>`):
  - bewerkbare naam, datumpil, voortgangsbalk "x van y oefeningen ingevuld";
  - alle oefeningen als inklapbare kaarten, **één tegelijk open** (`OPEN[workoutId]`); dicht toont de kaart de samenvatting (groen als ingevuld) of "Vorige keer (datum): …";
  - open: knop **Alle sets zoals vorige keer**, per set een kaart met **Gewicht (kg)** en **Reps** met **− / +** (kg per 2,5, reps per 1) of typen (bij focus wordt de waarde geselecteerd om meteen over te typen). Leeg veld: − of + begint bij de waarde van vorige keer. Per set een knop **✓ Zoals vorige keer / Klaar**: vult lege velden met vorige keer en vinkt de set af (groene rand). ✕ verwijdert een set, "+ Set toevoegen" kopieert de laatste set;
  - onderaan de open kaart: prullenbak (oefening uit deze workout) en **Volgende: <oefening> ›** of **Workout klaar**;
  - "+ Oefening toevoegen", "+ Nog een workout voor vandaag", "Workout verwijderen".
- Er is **geen RIR, geen workoutklok en geen rusttimer**.

### Voortgang (`#voortgang`)
- 4 stat-tegels: workouts deze week, volume deze week, totaal aantal workouts, weken op rij.
- Kracht per oefening: keuzelijst (gesorteerd op frequentie), geschatte 1RM, zwaarste set, verschil sinds de start, SVG-lijngrafiek.
- Volume per week: balken voor de laatste 8 weken.
- Persoonlijke records: zwaarste set per oefening (top 8).
- Lijngrafiek van het lichaamsgewicht.

### Lichaam (`#lichaam`)
- Resultatenkaart: BMI met categorie, rustverbruik (BMR), dagelijks verbruik (TDEE), eiwit per dag (1,6–2,2 g/kg) of vetvrije massa als het vetpercentage is ingevuld.
- Formulier in 3 kaarten: *Je lichaam*, *Je dag*, *Training*. Wordt automatisch opgeslagen.
- Knop "Gewicht van vandaag loggen" en een lijst met metingen (verwijderbaar).
- Kaart **Back-up**: "Back-up maken" (`exportData()`) bewaart `{app:'my-gym', v:1, exported, data:S}` als `my-gym-backup-YYYY-MM-DD.json`, via het deelmenu van iOS (`navigator.share` met bestand, bv. Bewaar in Bestanden) of anders als download. "Back-up terugzetten" is een `<label>` voor het verborgen `#impf`-bestandsveld; `importFile()` controleert het bestand, toont een bevestiging met aantallen en vervangt dan alle gegevens (een oude `active` uit de back-up wordt omgezet naar een gewone workout). Datum van de laatste back-up staat in `localStorage` onder `mygym-backup`.

## Berekeningen
- **e1RM:** `kg × (1 + reps / 30)` (Epley)
- **Volume:** som van `kg × reps`
- **BMR (Mifflin-St Jeor):** `10·kg + 6,25·cm − 5·leeftijd + (man +5 | vrouw −161 | onbekend −78)`
- **TDEE:** `BMR × factor`, factor = zittend 1,2 · gemengd 1,35 · staand 1,5 · zwaar 1,7 (standaard 1,3) + 0,035 per trainingsdag (max 7)
- **BMI:** `kg / (m²)`. Grenzen: <18,5 ondergewicht, <25 gezond gewicht, <30 overgewicht, anders obesitas.

## Ontwerp
- **Eén donker thema** (`color-scheme: dark`), geen lichte modus: één doorlopende achtergrond `--bg` #10131a met een warme oranje/roze gloed bovenaan (`body::before`, vast).
- **Logo** bovenaan: inline SVG van een witte halter in een afgerond vlak met verloop, naast de tekst **MY GYM** ("GYM" in verloop) en de datum van vandaag. Geen donkere kopband.
- Kleuren (CSS-variabelen op `:root`):
  - `--card` #191d26 · `--card2` #212633 · `--ink` #f3f4f7 · `--mute` #9aa2b1 · `--line` #2a303c · `--field` #232834
  - `--grad` linear-gradient(135deg, #ff7a3d, #ff3d74): **opvallende actieknoppen** (`.btn.pri`), geselecteerde kalenderdag, accenten
  - `--acc` #ff5a3c · `--accs` zachte accenttint (dagen met workout, datumpil) · `--ok` #4ade80 (afgevinkte set, zacht groen)
- **Setknoppen en -velden zijn discreet** (grijs `--field`), actieknoppen opvallend (verloop met schaduw).
- **Alles mooi afgerond:** knoppen 14–18px, chips en pills 999px, kaarten 22px, sheets 26px bovenaan.
- Respecteert safe areas (`env(safe-area-inset-*)`) en `prefers-reduced-motion`. Geen emoji als iconen: inline SVG.

## Ontwikkelomgeving (Windows-pc van Nick)
- Git is geïnstalleerd (`C:\Program Files\Git\cmd`) en aangemeld bij GitHub via Git Credential Manager; pushen werkt zonder extra stappen.
- Commits als `NickStalmans <NickStalmans@users.noreply.github.com>`.

## Bekende beperkingen
- Gegevens staan alleen in de `localStorage` van Safari: wist Nick de websitegegevens, dan is alles weg, tenzij hij een back-up maakte (handmatig, geen automatische synchronisatie).
- Geen offline-modus of eigen app-icoon (nog geen PWA-manifest of service worker).

## Ideeën / volgende stappen
1. **Leaderboard (gevraagd door Nick, uitgesteld):** een 4e tab naast Voortgang met groepen. Knop "Groep maken", mensen toevoegen aan een groep, en een wekelijkse competitie: wie ging deze week het vaakst naar de gym. Vraagt online opslag die tussen gebruikers gedeeld wordt. Voorkeur: **Firebase** (Nick maakt zelf een gratis project aan en geeft de webconfiguratie). Alternatief zonder account (jsonblob) is besproken maar minder veilig.
2. ~~Export/import-knop~~ (klaar). Eventueel een herinnering als de laatste back-up lang geleden is.
3. **PWA:** `manifest.json`, app-icoon (`apple-touch-icon`, bv. het halterlogo), service worker voor offline gebruik.
4. Plates-calculator; superset-markering.
5. Notities per oefening of workout.
6. Eventueel opsplitsen in losse bestanden (`css/`, `js/`) als `index.html` te groot wordt.
