# Ski Coach – projectcontext voor Claude Code

## Wat dit project is
**Ski Coach** is een web-app (PWA) van Nick om zijn skitechniek, vooral het **carven**, te verbeteren. De app meet nu met de GPS en de gyroscoop van de gsm. Het doel van de volgende fase is om **IMU-sensoren op de skischoenen** te koppelen via Bluetooth, zodat de app de **echte kanthoek** (edge angle) van elke ski meet, zoals Carv dat doet.

- Live: https://nickstalmans.github.io/My-Gym/ski/
- Code: map `ski/` in de repo `nickstalmans/My-Gym` (GitHub Pages)
- Taal van de UI: **Nederlands (Vlaams)**. Hou die taal aan in alle teksten.
- Testmoment: skireis naar Folgarida, **6–13 februari 2027**. Alles in fase 1 en 2 moet dan werken.

---

## Huidige architectuur (niet breken)
- **Eén bestand:** `ski/index.html` bevat de HTML, de CSS en vanilla JS (geen framework, geen build-stap). `Leaflet 1.9.4` via unpkg voor kaarten. Lettertype Barlow / Barlow Condensed.
- `ski/sw.js`: een service worker, eerst netwerk, na 3,5 s of offline de cache (cache-naam `skicoach-v1`). **Verhoog de cache-versie** bij grote wijzigingen, of zorg dat de nieuwe versie zeker geladen wordt.
- `ski/manifest.json` en de iconen: home-screen-app.
- **Opslag:** `localStorage` key `skicoach-v1` → `S = {areas, sessions, cfg:{goal, wake, mode}}`. Volledige tracks in IndexedDB `skicoach` (store `kv`, keys `trk-<id>` en `active`). **Bestaande data moet blijven werken.** Nieuwe velden voeg je toe met defaults (zie `def()` en `load()`), niet door het formaat te wijzigen.
- **Back-up/export:** `exportData()` maakt JSON met `app:'skicoach'`. Nieuwe velden moeten mee in de export en import.
- **Routing:** via de hash, `VIEWS = {live, dagen, dag, gebieden, gebied, leren, instellingen}`.
- **Meetpijplijn:**
  - `startSensors()` → `navigator.geolocation.watchPosition` + `devicemotion`
  - `feedFix(T, f)`: GPS-fix → snelheid, koers, hoogte, toestand `stil | lift | afdaling`, runs, afdaling
  - `feedYaw(T, t, y)`: gyro (draaisnelheid rond de verticale as) → `leanFrom()`
  - `leanFrom(T, t, w)`: **lean angle = atan(v·ω/g)** = de hellingshoek van het lichaam (zwaartepunt) in de bocht
  - Bochtdetectie: drempel 8°, minimaal 600 ms → `T.turns = [[t_s, ±maxLean]]`. Runs houden `nL/sL/mL` en `nR/sR/mR` bij (aantal/som/max per kant).
  - `summarize(T)`, `symCard()`, `level()`, `tipsFor()`: samenvatting, symmetrie en tips
- **Zakmodus** + `wakeLock`: het scherm blijft aan, want een web-app stopt met meten als het scherm uitgaat.
- `demoTrack()`: genereert voorbeelddata met een seeded RNG.

Stijl: compacte, dichte JS (korte namen, one-liners). Volg die stijl in `index.html`.

---

## Doel van de volgende fase: schoensensoren
### Waarom
De app schat nu de **lean angle van het lichaam**. Een sensor op de schoen meet de **kanthoek van de ski**. Het verschil daartussen is de **angulatie** (knieën en heupen naar binnen, bovenlichaam rechter), en dat is het kenmerk van goed carven.

`angulatie = kanthoek(schoen) − lean(lichaam)`

Voorbeeld: het lichaam helt 35° en de ski staat op 50° → goede angulatie. Bij 35°/35° helt de skiër "als één blok". Dit wordt een kernmetric van de app.

### Hardware (gekozen)
- **Seeed Studio XIAO nRF52840 Sense** (MPN 102010469), één per schoen, plus één reserve.
  - nRF52840 (Cortex-M4F, 64 MHz), BLE 5.0, 1 MB flash / 256 kB RAM, 2 MB QSPI-flash
  - 6-axis IMU **LSM6DS3TR-C** (accelerometer + gyro), lader BQ25101, USB-C
- LiPo 3,7 V, 250–350 mAh, gesoldeerd aan de BAT+/BAT−-pads (optioneel een schuifschakelaar in de +-draad)
- Behuizing: 3D-print in PETG/ASA, met een band rond de powerstrap van de skischoen (zoals Carv 2)
- Ter vergelijking: Carv 2 = nRF52832 + 6-axis IMU + nPM1100 PMIC. Hetzelfde principe.
- Kant-en-klaar alternatief, als solderen geen optie is: MbientLab MetaMotionS (BMI270, ingebouwde fusie). Het protocol hieronder is dan niet van toepassing; gebruik dan de MetaWear-API.

---

## BLE-protocol (contract tussen firmware en app)
Alle multi-byte-waarden zijn **little-endian**. Basis-UUID: `c6a7XXXX-8c8b-49ec-934c-c8907126fb59`

| Wat | UUID | Eigenschappen |
|---|---|---|
| Service "SkiSense" | `c6a70001-8c8b-49ec-934c-c8907126fb59` | |
| Data | `c6a70002-8c8b-49ec-934c-c8907126fb59` | notify |
| Control | `c6a70003-8c8b-49ec-934c-c8907126fb59` | write |
| Info | `c6a70004-8c8b-49ec-934c-c8907126fb59` | read |
| Battery Service (standaard) | `0x180F` / Battery Level `0x2A19` | read, notify |

**Advertising-naam:** `SkiSense-L` of `SkiSense-R` (kant opgeslagen in flash, in te stellen via een control-commando).

### Data-pakket (notify)
```
Header (8 bytes)
  u8   version      = 1
  u8   flags        bit0: side (0=L, 1=R), bit1: raw mode, bit2: gekalibreerd
  u16  seq          pakketteller (detecteer verloren pakketten)
  u32  t0_ms        sensortijd van de eerste sample (ms sinds boot)
Samples (N × 8 bytes), N = (len − 8) / 8, interval = 1000/rate ms
  i16  roll_cd      rolhoek schoen t.o.v. kalibratie, centigraden (teken: zie conventie hieronder)
  i16  pitch_cd     pitchhoek, centigraden
  i16  yawrate_dd   draaisnelheid rond de verticale as, 0,1 °/s
  i16  accn_mg      grootte van de versnelling, mg (voor g-krachten en schokken)
```
- Standaard **100 Hz**. De firmware vraagt een MTU van 247 aan en vult zoveel samples per pakket als passen (bij 100 Hz ongeveer 10 per pakket, 10 pakketten/s). Bij MTU 23 vallen de pakketten terug naar 1–2 samples; de app leest N altijd af uit de lengte.
- **Raw mode** (debug, flag bit1): de samples zijn dan 12 bytes = `ax, ay, az (mg), gx, gy, gz (0,1 °/s)`, alles i16.
- **Tekenconventie:** roll positief = de schoen kantelt naar de **linkerkant van de skiër**. De app zet dit per schoen om naar "op de binnenkant/buitenkant" afhankelijk van de bochtrichting.

### Control-commando's (write)
| Byte 0 | Betekenis | Payload |
|---|---|---|
| `0x01` | start streamen | – |
| `0x02` | stop streamen | – |
| `0x03` | kalibreren (3 s stilstaan, legt het nulpunt vast in flash) | – |
| `0x04` | rate instellen | u8: 25/50/100/200 Hz |
| `0x05` | raw mode aan/uit | u8: 0/1 |
| `0x06` | tijdsync: de app stuurt zijn eigen tijd | u32 app_ms (de firmware antwoordt in de volgende header-t0 of via info) |
| `0x10` | kant instellen | u8: 0=L, 1=R |
| `0x20` | slaapstand (deep sleep, wakker via beweging/knop) | – |

### Info (read)
JSON-string, bijvoorbeeld `{"fw":"0.1.0","side":"L","rate":100,"cal":true,"imu":"LSM6DS3TR-C"}`

---

## Firmware (map `firmware/`, nog te maken)
- Arduino (Seeed nRF52 Boards-pakket, **de niet-mbed variant** voor Bluefruit-BLE en een laag verbruik) + bibliotheek `Seeed Arduino LSM6DS3`. Alternatief: Zephyr/nRF Connect SDK.
- IMU-instellingen: **accelerometer ±16 g, gyro ±2000 °/s**, ODR ≥ 208 Hz, uitgelezen via interrupt/FIFO.
- **Sensorfusie op de chip:** Madgwick- of Mahony-filter, **6-axis zonder magnetometer** (metalen bindingen verstoren de magnetometer). Output: quaternion → roll/pitch.
- Kalibratie: rustpositie (plat, stilstaand) → nul-oriëntatie + gyro-bias, opgeslagen in flash.
- Batterijspanning lezen → Battery Service (%).
- Energie: deep sleep bij geen beweging (bijvoorbeeld > 5 min), wakker via IMU wake-up interrupt. Doel: een volle skidag (≥ 8 u streamen).
- Fallback-logging naar de 2 MB QSPI-flash, alleen tijdens beweging en alleen fused data (ruwe data op 100 Hz vult de flash in ongeveer 20 min), uit te lezen via USB-serieel.
- `tools/`: Python-scripts (pyserial/bleak + matplotlib) om live te plotten en logs uit te lezen. Handig voor bureautests: kantel het bord op 30°/45° tegen een geodriehoek of hellingmeter en controleer de hoek.

---

## App: wat er moet bijkomen
### 1. Sensorkoppeling (scherm Instellingen → "Bluetooth-sensor")
- Verbinden via **Web Bluetooth** (`navigator.bluetooth.requestDevice({filters:[{namePrefix:'SkiSense'}], optionalServices:[SERVICE_UUID,'battery_service']})`), voor **twee sensoren** (L en R).
- Toon de status per sensor: verbonden, batterij %, gekalibreerd, aantal verloren pakketten.
- Knoppen: verbinden/ontkoppelen, **kalibreren** (instructie: "Sta 3 s stil op een vlakke ondergrond"), kant L/R wisselen.
- Automatisch opnieuw verbinden na een verbroken verbinding (`gattserverdisconnected`), met backoff.
- Onthoud de gekoppelde apparaten (`navigator.bluetooth.getDevices()` waar ondersteund).

### 2. Gesimuleerde sensor (eerst bouwen!)
- Instellingen → "Gesimuleerde sensor" aan/uit. Een generator die pakketten in **hetzelfde binaire formaat** maakt (zodat ook de parser getest wordt): sinusvormige bochten van ±10–55° kanthoek, met een instelbare asymmetrie L/R, een binnenski die iets achterloopt, en ruis. Gebruik dezelfde seeded RNG-stijl als `demoTrack()`.
- Zo kan alles gebouwd en getest worden voordat de hardware binnen is.

### 3. Integratie in de meetpijplijn
- Nieuwe functie **`feedEdge(T, t, side, rollDeg, yawRate, accn)`**, naast `feedYaw`.
- Tijdsync: zet de sensortijd om naar de app-tijd via het `0x06`-commando en een offset per sensor (drift corrigeren met regressie).
- Als er een sensor is, kan de **bochtdetectie** de yawrate van de schoen gebruiken (nauwkeuriger dan de gsm in een zak). Hou de huidige gsm-methode als fallback.
- **Kanthoek t.o.v. de helling:** v1 = roll t.o.v. de kalibratie (zwaartekracht). v2 = corrigeer voor de hellingshoek: schat de helling per run (gemiddelde pitch/roll tijdens rechtdoor glijden met een lage yawrate, en/of de GPS-hoogtegradiënt).
- Per bocht opslaan (uitbreiding van `T.turns` met defaults, achterwaarts compatibel):
  - max kanthoek **buitenski** en **binnenski**
  - **parallelliteit** = verschil buiten/binnen (A-frame-detectie)
  - **edge build-up** = tijd van 0 naar 80% van de max kanthoek (vroeg op de kant = goed)
  - **angulatie** = max kanthoek − max lean (lichaam)
  - max g-kracht (`accn`)
- Tussen de bochten: **kantwissel-duur** = tijd dat beide ski's binnen ±5° plat liggen.
- Per run en per dag: gemiddelde en maximum per kant, **L/R-symmetrie**, de trend over de dagen.

### 4. Weergave
- **Live-scherm:** extra meters voor de kanthoek L/R (en de angulatie) naast de bestaande meters.
- **Dag- en run-detail:** een grafiek van de kanthoek in de tijd per run (L en R over elkaar), bochten gemarkeerd. De kaartkleur kan op kanthoek in plaats van op lean (`cfg.mode`: `'lean' | 'speed' | 'edge'`).
- **Symmetriekaart:** uitbreiden met de kanthoek en de angulatie per kant.
- **Tips (`tipsFor`):** regelgebaseerd, één focuspunt per keer, bijvoorbeeld:
  - "Je kanthoek in linksbochten is 8° lager dan rechts. Focus op je linkerbocht."
  - "Je binnenski staat 12° minder op de kant: A-frame. Druk je binnenknie mee naar binnen."
  - "Je lichaam helt bijna even veel als je ski: weinig angulatie. Hou je bovenlichaam rechter."
  - "Lange kantwissel: rol sneller van kant naar kant."
- **Leren-scherm:** uitleg over kanthoek vs. lean vs. angulatie.

### 5. Later
- **Live audiofeedback** via oortjes (Web Speech API of een toon die stijgt met de kanthoek), met een focusmodus per oefening.
- **Video-sync:** filmen en de sensordata over de beelden leggen.

---

## Platform-beperkingen
- **Safari/iOS ondersteunt geen Web Bluetooth.** Nick gebruikt een iPhone.
  - Korte termijn: de app openen in **Bluefy** (een iOS-browser met Web Bluetooth). Test wake lock en de stabiliteit daar.
  - Middellange termijn: **Capacitor** verpakt `index.html` als native iOS-app, met `@capacitor-community/bluetooth-le`. Dat maakt opnemen **met het scherm uit** (background BLE) mogelijk. Je hebt een Mac met Xcode nodig. Schrijf de BLE-laag daarom als **adapter** (`BleWeb` / `BleCapacitor` / `BleSim` met dezelfde interface), zodat overstappen eenvoudig is.
- Web Bluetooth vereist HTTPS (GitHub Pages is oké) en een gebruikersgebaar om te verbinden.
- Een web-app meet niet met het scherm uit, dus de zakmodus en wake lock blijven nodig.

---

## Roadmap
1. **Gesimuleerde sensor** + BLE-adapterlaag + parser + instellingenscherm (kan nu al)
2. **Firmware v0.1:** IMU uitlezen, raw stream, Python-plotscript → bureautest
3. **Firmware v0.2:** fusie, kalibratie, fused stream, batterij, slaapstand
4. **App:** `feedEdge`, metrics per bocht, grafieken, symmetrie, angulatie, tips
5. **Behuizing** printen + montage op de schoen
6. **Pistetest Folgarida** (6–13 feb 2027): elke ochtend kalibreren, 's avonds data bekijken, algoritmes tunen
7. Daarna: Capacitor-app, live audiofeedback, hellingscorrectie v2

## Werkwijze
- Claude schrijft de code. Nick flasht en test op de hardware en stuurt foutmeldingen, screenshots of logbestanden terug.
- Kleine, testbare stappen. Nooit bestaande sessies of back-ups onbruikbaar maken.
- Commit pas na een werkende test in de browser. Hou `index.html` zonder build-stap.

---

## Status (bijgewerkt 2026-12-14)
**Klaar in de app (roadmap 1 + 4):**
- Engine (`/*ENGINE*/` … `/*END*/`, los te testen in node): `buildPacket`, `parsePacket` (ook raw mode), `mkSync`/`syncT`/`toApp`/`ingest` (tijdsync: per 10 s minimale vertraging + lineaire regressie tegen drift), `feedEdge`, `endETurn`, `turnStats`.
- Bochten met sensor: `[t_s, ±lean, ±kanthoek buitenski, kanthoek binnenski, op-de-kant ms, kantwissel ms, max g×10]` (teken = bochtrichting, + = rechts). Oude bochten `[t_s, ±lean]` blijven werken. Met sensor telt `feedEdge` de bochten; `leanFrom` alleen nog zonder sensor.
- Punten krijgen `p[7]` = max kanthoek (alleen met sensor). Track in IndexedDB krijgt `edg: [[0,2s-blok, 0=L|1=R, inc°]]` (grootste waarde per 0,2 s, alleen tijdens afdaling).
- Samenvatting met sensor: `edge, eL, eR, meL, meR, angL, angR, par, bu, tr, g`.
- Adapters `BleWeb` / `BleSim` (zelfde interface attach/cmd/off); `BleCapacitor` nog te maken. Sensorstatus in `SENS.L/R`; gekoppelde toestellen in `S.cfg.sens`; simulator `S.cfg.sim`, asymmetrie `S.cfg.simAsym`.
- UI: Instellingen › Schoensensoren (status, batterij, kalibratie, verloren pakketten, live hoek, wissel L/R, simulator), live-kaart Kanthoek + angulatie, dag: Jouw focus, Links tegenover rechts, Techniek, grafiek kanthoek per afdaling (scrollbaar, tik voor waarden), kaartkleur `cfg.mode='edge'`, tips met één focuspunt.
- Kleuren links/rechts `--L:#2fa4e8` / `--R:#dc7a26` (gevalideerd met de dataviz-validator op de donkere achtergrond).
- `demoTrack()` stuurt ook twee gesimuleerde schoensensoren door de echte parser.

**Nog te doen:** firmware (roadmap 2–3, map `firmware/`), Python-tools, hellingscorrectie v2, Capacitor-adapter, audiofeedback, video-sync.
