# My Gym: projectcontext voor Claude

## Wat dit is
My Gym is een mobiele gym-app (webapp) om workouts te loggen: eigen workouts (bv. Push, Pull, Legs) met oefeningen, en per dag de sets met kg, reps en optioneel RIR. Daarnaast een voortgangspagina en een pagina met lichaamsgegevens. De eigenaar is Nick; hij gebruikt de app op zijn **iPhone in Safari**, vastgezet op zijn beginscherm.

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
- Routing via de hash: `#workout`, `#voortgang`, `#lichaam`. Onderaan een vaste navigatiebalk met 3 tabs.
- Rendering: template strings plus `innerHTML`. Gebruikerstekst gaat altijd door `esc()`.
- Event delegation: knoppen hebben `data-act="..."`, invoervelden `data-f` (workout) of `data-p` (profiel).
- Eigen bottom sheet (`#ov` / `#sh`, via `openSheet()` / `closeSheet()` / `confirmSheet()`) voor alle menu's en bevestigingen. **Gebruik geen** `alert()`/`confirm()`/`prompt()`.

## Opslag
- **Lokaal:** `localStorage`, sleutel **`setlog-v1`** (bewust niet hernoemd, anders is Nicks data weg), met het volledige state-object `S`. Gegevens staan alleen op het toestel.
- De code heeft ook een pad voor de claude.ai `db`-capability (`claude.use('db')`, documenten onder `data/users/<id>/`: `profile`, `active`, `templates`, `w-<id>`). Buiten claude.ai bestaat `window.claude` niet en wordt alleen lokaal opgeslagen. Er is geen zichtbare statusindicator meer.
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
    { id, tid?, name, start, ex: [{ name, sets: [{ kg, reps, rir }] }] }
  ],
  active: null | { id, tid, name, start, day: 'YYYY-MM-DD', ex: [{ name, sets: [{ kg, reps, rir, done }] }] }
}
```
- Waarden van kg/reps/rir zijn strings (zoals ingetypt); omzetten met `num()`.
- `start` is een timestamp op de gekozen dag (met het huidige uur), zodat een workout op een vroegere datum gelogd kan worden.

## Functies per pagina
### Workout (`#workout`)
- **Zonder actieve workout**, van boven naar onder:
  1. Kaart "Klaar om te trainen?" met **één knop "+ Voeg workout toe"**.
  2. **Mijn workouts** (alleen zichtbaar als er templates zijn): per workout naam, aantal oefeningen, "vorige keer", de oefeningen, een potlood (bewerken) en de knop **"Voeg toe aan een datum"**. Die opent een sheet met Vandaag, Gisteren, de 5 dagen daarvoor en een datumkiezer (niet in de toekomst).
  3. **Kalender** (maandweergave, week start op maandag): dagen met een workout zijn gemarkeerd. Tik op een dag om de workouts van die dag te zien (oefeningen met sets en kg, volume, knop Verwijderen) en "+ Workout toevoegen op …" (kies een van je workouts).
- **Voeg workout toe** (`tplEditor`, 2 stappen in een sheet):
  1. Naam ingeven of een suggestie kiezen: Push, Pull, Legs, Armen en schouders, Chest en back (`SUG`). Knop **"Voeg oefeningen toe"**.
  2. Oefeningen toevoegen (tekstveld met datalist-suggesties uit `LIB` en de historiek), verwijderen met ✕, knop **"Workout opslaan"**. Bij bewerken ook "Naam wijzigen" en "Workout verwijderen".
- **Actieve workout:** bewerkbare naam, een datumpil (Vandaag / di 1 dec) **zonder lopende klok**, knoppen Annuleren en Workout afronden.
  - Per oefening "Vorige keer (datum): 3 sets · 60 kg × 10, 8, 8". Het aantal setrijen is dat van de vorige keer (anders 3). Setrijen **Set | kg | Reps | RIR | ✓**, met de waarden van de vorige keer als placeholder. ✓ vult lege velden aan met de vorige waarden en start een **rusttimer van 90 s** (pill boven de navigatie, met +30 s en Stop). Tik op het setnummer om een set te verwijderen.
  - "+ Oefening toevoegen" opent de oefeningkiezer (zoeken, groepen uit `LIB`, eigen oefeningen, nieuwe naam).
- **Afronden:** lege sets en oefeningen worden weggefilterd, de workout gaat in `workouts` (gesorteerd), de kalender springt naar die dag en je krijgt een toast met het volume.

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
- Kaart **Back-up**: "Back-up maken" (`exportData()`) bewaart `{app:'my-gym', v:1, exported, data:S}` als `my-gym-backup-YYYY-MM-DD.json`, via het deelmenu van iOS (`navigator.share` met bestand, bv. Bewaar in Bestanden) of anders als download. "Back-up terugzetten" is een `<label>` voor het verborgen `#impf`-bestandsveld; `importFile()` controleert het bestand, toont een bevestiging met aantallen en vervangt dan alle gegevens. Datum van de laatste back-up staat in `localStorage` onder `mygym-backup`.

## Berekeningen
- **e1RM:** `kg × (1 + (reps + RIR) / 30)` (Epley, gecorrigeerd met RIR)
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
- Een gelogde workout kan niet bewerkt worden, alleen verwijderd.
- Geen offline-modus of eigen app-icoon (nog geen PWA-manifest of service worker).

## Ideeën / volgende stappen
1. ~~Export/import-knop~~ (klaar). Eventueel een herinnering als de laatste back-up lang geleden is.
2. **PWA:** `manifest.json`, app-icoon (`apple-touch-icon`, bv. het halterlogo), service worker voor offline gebruik.
3. Gelogde workouts achteraf bewerken.
4. Instelbare rusttijd per oefening; plates-calculator; superset-markering.
5. Notities per oefening of workout.
6. Eventueel opsplitsen in losse bestanden (`css/`, `js/`) als `index.html` te groot wordt.
