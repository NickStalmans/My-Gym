# My Gym (Setlog): projectcontext voor Claude

## Wat dit is
Setlog is een mobiele gym-app (webapp) om workouts te loggen: oefeningen, sets, kg, reps en RIR (reps in reserve). De app heeft ook een voortgangspagina en een pagina met lichaamsgegevens. De eigenaar is Nick en hij gebruikt de app op zijn **iPhone in Safari**, vastgezet op zijn beginscherm.

- **Repository:** https://github.com/NickStalmans/my-gym (branch `main`)
- **Live link (werkt nu):** https://raw.githack.com/NickStalmans/my-gym/main/index.html
- **GitHub Pages (nog niet ingeschakeld):** https://nickstalmans.github.io/my-gym/. Aanzetten via Settings → Pages → branch `main`, `/ (root)`.
- Er bestaat ook een eerdere versie als claude.ai-artifact (https://claude.ai/artifact/MrFcxQpZTcWBoHXUpJP7Ld). Die bewaart gegevens in het claude.ai-account. Deze repository is nu de hoofdversie.

## Werkafspraken
- **Taal:** alle UI-teksten en communicatie in het **Nederlands** (Vlaams).
- **Mobiel eerst:** ontwerp voor een iPhone-scherm (vanaf 360px breed) en test elke wijziging op smal formaat. Klikdoelen minstens 44px, invoervelden minstens 16px (anders zoomt iOS in).
- Houd de app **duidelijk en overzichtelijk**: dat is de belangrijkste wens van Nick.
- Na een wijziging: commit en push naar `main`. De raw.githack-link toont dan automatisch de nieuwe versie (soms met een paar minuten cache).

## Architectuur
- **Eén bestand:** `index.html` met inline CSS en JavaScript (vanilla, geen framework, geen build-stap).
- Lettertypes via Google Fonts: **Barlow Condensed** (titels/cijfers) en **Barlow** (tekst).
- Routing via de hash: `#workout`, `#voortgang`, `#lichaam`. Onderaan staat een vaste navigatiebalk met 3 tabs.
- Rendering: template strings plus `innerHTML`. Gebruikerstekst gaat altijd door `esc()`.
- Event delegation: knoppen hebben `data-act="..."` en invoervelden `data-f` (workout) of `data-p` (profiel).
- Eigen bottom sheet (`#ov` / `#sh`) voor de oefeningkiezer en voor bevestigingen. **Gebruik geen** `alert()`/`confirm()`/`prompt()`.

## Opslag
- **Lokaal:** `localStorage`, sleutel **`setlog-v1`**, met daarin het volledige state-object `S`. Op GitHub is dit de enige opslag, dus gegevens staan alleen op het toestel.
- De code heeft ook een pad voor de claude.ai `db`-capability (`claude.use('db')`, documenten onder `data/users/<id>/`: `profile`, `active`, `w-<id>`). Buiten claude.ai is `window.claude` er niet en valt de app terug op lokaal. Statusindicator rechtsboven: "Alleen op dit toestel" / "Opgeslagen in je account".
- Datum altijd lokaal (`dstr(new Date())`), nooit `toISOString()`. Kommagetallen worden ondersteund via `num()` (vervangt `,` door `.`).

### Datamodel
```js
S = {
  profile: {
    sex, age, height, weight, fat, waist,            // lichaam
    job, jobType, workH, sitH, activeH, sleepH, steps, // dag (jobType: zittend|gemengd|staand|zwaar)
    days, goal, notes,                                // training (goal: spier|kracht|vet|fit)
    weights: [{ d: 'YYYY-MM-DD', kg }]                // gewichtslog, 1 per dag
  },
  workouts: [ // nieuwste eerst
    { id, name, start, end, ex: [{ name, sets: [{ kg, reps, rir }] }] }
  ],
  active: null | { id, name, start, ex: [{ name, sets: [{ kg, reps, rir, done }] }] }
}
```
Waarden van kg/reps/rir zijn strings (zoals ingetypt); omzetten gaat met `num()`.

## Functies per pagina
### Workout (`#workout`)
- Zonder actieve workout: knop "Start nieuwe workout", chips "Herhaal een vorige" (laatste 4 unieke namen) en historiek als uitklapbare kaarten (`<details>`) met volume, duur, sets en de knoppen Opnieuw doen en Verwijderen.
- Met actieve workout: bewerkbare naam, lopende klok, de knoppen Annuleren en Workout afronden.
- Per oefening: "Vorige keer: …", setrijen **Set | kg | Reps | RIR | ✓**. Placeholders tonen de waarden van de vorige keer. ✓ vult lege velden aan met de vorige waarden en start een **rusttimer van 90 s** (pill boven de navigatie, met +30 s en Stop). Tik op het setnummer om de set te verwijderen.
- Oefeningkiezer: zoekveld, groepen (Borst, Rug, Benen, Schouders, Armen, Core in `LIB`), eigen oefeningen uit de historiek, of een nieuwe naam typen (Enter of de knop).
- Afronden: lege sets en oefeningen worden weggefilterd, de workout gaat bovenaan `workouts` en je krijgt een toast met het volume.

### Voortgang (`#voortgang`)
- 4 stat-tegels: workouts deze week, volume deze week, totaal aantal workouts, weken op rij.
- Kracht per oefening: keuzelijst (gesorteerd op frequentie), geschatte 1RM, zwaarste set, verschil sinds de start, plus een SVG-lijngrafiek.
- Volume per week: HTML-balken voor de laatste 8 weken (week start op maandag).
- Persoonlijke records: zwaarste set per oefening (top 8).
- Lijngrafiek van het lichaamsgewicht (uit `profile.weights`).

### Lichaam (`#lichaam`)
- Donkere resultatenkaart: BMI met categorie, rustverbruik (BMR), dagelijks verbruik (TDEE), eiwit per dag (1,6–2,2 g/kg) of vetvrije massa als het vetpercentage is ingevuld.
- Formulier in 3 kaarten: *Je lichaam*, *Je dag*, *Training*. Wordt automatisch opgeslagen bij typen.
- Knop "Gewicht van vandaag loggen" en een lijst met metingen (verwijderbaar).

## Berekeningen
- **e1RM:** `kg × (1 + (reps + RIR) / 30)` (Epley, gecorrigeerd met RIR)
- **Volume:** som van `kg × reps`
- **BMR (Mifflin-St Jeor):** `10·kg + 6,25·cm − 5·leeftijd + (man +5 | vrouw −161 | onbekend −78)`
- **TDEE:** `BMR × factor`, factor = zittend 1,2 · gemengd 1,35 · staand 1,5 · zwaar 1,7 (standaard 1,3) + 0,035 per trainingsdag (max 7)
- **BMI:** `kg / (m²)`. Grenzen: <18,5 ondergewicht, <25 gezond gewicht, <30 overgewicht, anders obesitas.

## Ontwerp
- Idee: het logboek op het klembord in de gym, met een rode halterschijf als accent.
- Kleuren (CSS-variabelen, licht en donker via `light-dark()`):
  - `--bg` #f3f2ee / #111315 · `--card` #fff / #1b1e22 · `--ink` #15171a / #eceef0
  - `--mute` #61666c / #9aa1a8 · `--line` #e2e0d9 / #2c3035 · `--field` #f5f4f0 / #25292e
  - `--iron` #1d2126 (kopband, donkere tegels) · `--acc` #ff4b2b (accent, afgevinkte sets) · `--accs` lichte accenttint
- Respecteert safe areas (`env(safe-area-inset-*)`) en `prefers-reduced-motion`.
- Geen emoji als iconen: de navigatie gebruikt inline SVG.

## Bekende beperkingen
- Gegevens staan alleen in de `localStorage` van Safari: wist Nick de websitegegevens, dan is alles weg. Er is nog geen back-up of synchronisatie.
- GitHub Pages is nog niet ingeschakeld (moet Nick zelf doen in de repository-instellingen).
- Geen offline-modus of eigen app-icoon (nog geen PWA-manifest of service worker).

## Ideeën / volgende stappen
1. **Export/import-knop** (JSON) als back-up van alle gegevens.
2. **PWA:** `manifest.json`, app-icoon (`apple-touch-icon`), service worker voor offline gebruik.
3. Workout-templates/schema's (bv. Push/Pull/Legs) apart van de historiek.
4. Instelbare rusttijd per oefening; plates-calculator; superset-markering.
5. Notities per oefening of workout; RPE als alternatief voor RIR.
6. Eventueel opsplitsen in losse bestanden (`css/`, `js/`) als `index.html` te groot wordt.
