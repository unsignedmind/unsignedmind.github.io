# Infinity Chess

Schach auf einem Brett ohne Rand, als installierbare Web-App ohne Framework und ohne Build-Schritt:
https://unsignedmind.github.io/infinity-chess/

## Entwickeln

```sh
npm install      # nur Werkzeuge: ESLint und Prettier
npm start        # http://localhost:8080/
npm run check    # Lint, Format, Tests und Release-Stand prüfen
```

ES-Module laden nicht über `file://`, deshalb der kleine Server. Lokal ist der Service Worker aus, damit Änderungen
sofort sichtbar sind. Mit `http://localhost:8080/?sw` lässt er sich testen.

## Veröffentlichen

```sh
npm run release  # Version, Vorladeliste und Prüfsummen in index.html und sw.js schreiben
npm run check
```

Bringt der Stand etwas, das Spieler bemerken, vorher einen Eintrag in `src/data/neuigkeiten.js` anhängen. Nach dem
Update zeigt die App alle Einträge, die auf dem Gerät noch nicht zu sehen waren. Ohne neuen Eintrag erscheint nichts.

Danach committen. GitHub Pages liefert den Stand auf `main` direkt aus. **Ohne `npm run release` bekommen
installierte Apps die Änderung nicht**, die CI schlägt dann fehl.

## Neue Funktionen als Beta testen

Entwickelt wird immer in `infinity-chess/` auf einem eigenen Branch. Die Beta ist nur eine erzeugte Kopie davon unter
https://unsignedmind.github.io/infinity-chess-beta/, mit eigenem Namen, eigenen Spielständen und eigenem
Offline-Speicher.

1. Funktion auf einem Branch bauen, zum Beispiel `feature-x`, dann `npm run release` und committen.
2. Beta erzeugen und veröffentlichen. `main` enthält danach nur den Beta-Ordner, die App bleibt unverändert:

   ```sh
   git switch -c beta-x main
   npm run beta -- feature-x
   git add ../infinity-chess-beta
   git commit -m "Infinity Chess: beta for feature x"
   ```

   Diesen Branch nach `main` mergen. Für Korrekturen `feature-x` ändern und den Schritt wiederholen.

3. Passt alles: `main` in `feature-x` holen, `npm run release`, committen und `feature-x` nach `main` mergen. Bei
   Konflikten in `index.html` oder `sw.js` nur die eigenen Änderungen auflösen, Version und Prüfsummen schreibt
   `npm run release` neu.
4. Den Beta-Ordner mit `git rm -r ../infinity-chess-beta` entfernen. Eine installierte Beta aktualisiert sich, sobald
   dort wieder eine liegt.

## Elo der Bots

`src/data/botelo.js` sagt je Modus und Brettgröße, welche Stärke des Bots welcher Elo entspricht. Die Werte sind
gemessen: Die Bots spielen gegeneinander, der schwächste ist mit 400 festgelegt. Nach Änderungen an Bot, Bewertung,
Regeln oder Figuren neu messen, das dauert einige Stunden:

```sh
npm run elo                         # alles, oder nur einzelne: npm run elo -- armee-6
npm run elo -- --pruefe klassisch-5 # Abstände benachbarter Bots nachmessen, sollten bei +200 liegen
```

## Strategie-Lektionen

Texte und Beispiele stehen in `src/data/strategielektionen.js`, die Aufgaben in `src/data/strategieaufgaben.js`. Die
Aufgaben sind erzeugt: Jeder mögliche Zug ist von der Suche benotet, samt Antwort des Gegners. Neue entstehen in drei
Schritten, `benotet.jsonl` sammelt alle bisherigen:

```sh
node tools/strategie/suchen.mjs 120 schau stark > gefunden.jsonl
node tools/strategie/benoten.mjs gefunden.jsonl 0 1 >> tools/strategie/benotet.jsonl
node tools/strategie/einbauen.mjs tools/strategie/benotet.jsonl
```

## Kronen und Shop

`src/lib/kronen.js` legt fest, was eine Partie oder ein Rätsel bringt, `src/data/shop.js`, was es zu kaufen gibt. Ein neues
Brett oder App-Design ist dort nur ein weiterer Eintrag mit seinen Farben. Die Formen der Figurensets stehen in
`src/data/figuren.js`. Farben gehören deshalb als Variable in die
Stylesheets, nicht als fester Wert. `tests/shop.test.js` prüft, ob alles lesbar bleibt.

## Ton

Alle Klänge entstehen mit Web Audio in `src/ui/klaenge.js`, es gibt keine Dateien. Welcher Zug wie klingt, steht in
`src/ui/zugklang.js`. Abgespielt wird über `src/ui/ton.js`, immer dort, wo etwas geschieht, und nie in `zeichne()`.

## Erfolge

`src/data/erfolge.js` legt Texte, Bedingungen, Mindest-Elo und Stufen fest, `src/data/abzeichen.js` die Motive. Was in einer
Partie geschehen ist, liest `src/engine/merkmale.js` aus der fertigen Partie. Ein neuer Erfolg braucht in
`tests/erfolge.test.js` eine Partie, die ihn verdient, und eine, die knapp daneben liegt.

## Aufbau

```
index.html      Gerüst aller Bildschirme
sw.js           Service Worker: offline und Updates
styles/         ein Stylesheet je Bereich, Reihenfolge wie in index.html
src/
  main.js       Einstieg
  router.js     Bildschirme und Wege dazwischen
  features/     je Bereich ein Ordner: partie, rueckblick, raetsel, einrichten, archiv, profil, shop, ton, …
  ui/           gemeinsame Teile der Oberfläche: Brett, Figuren, untere Leiste, Aktionsleiste, Overlay
  i18n/         Deutsch und Englisch
  state/        gemeinsamer Zustand und einziger Zugang zum localStorage
  data/         Tagesrätsel, Startstellungen, Figuren, Bots samt Sprüchen und Waren des Shops
  engine/       Spielregeln und Bot, ohne DOM, läuft auch im Worker
  lib/          kleine Helfer, dazu Embla Carousel (MIT) für das Wischen zwischen den Bereichen
tests/          Tests mit node:test
tools/          Entwicklungsserver, Release, Beta und Elo-Messung
```

Regeln, die `tests/projekt.test.js` und ESLint prüfen:

- Importe zeigen nur zu tieferen Schichten: `main` → `features` → `router` → `ui` → `i18n` → `state` → `data` →
  `engine` → `lib`. Zyklen gibt es nicht.
- `engine/` greift nicht auf die Seite zu.

Damit untere Schichten die oberen nicht kennen müssen, tragen sich die Bereiche beim Start ein:

- `registriereRoute` (`router.js`): was beim Betreten und Verlassen eines Bildschirms geschieht
- `registriereAnsicht` (`ui/ansicht.js`): was auf dem Spielfeld zu sehen ist. Nach jeder Änderung genügt `zeichne()`.
- `AKTIONEN` (`ui/aktionsleiste.js`): was ein Knopf unter dem Brett tut

Namen und Kommentare im Code sind deutsch. Neue Texte stehen als `L('deutsch', 'englisch')` an Ort und Stelle; feste
Texte aus `index.html` werden in `i18n/englisch.js` übersetzt.
