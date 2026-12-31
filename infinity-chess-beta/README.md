# Infinity Chess

Schach auf einem Brett ohne Rand, als installierbare Web-App ohne Framework und ohne Build-Schritt:
https://unsignedmind.github.io/infinity-chess/

Dieser Ordner ist die **Beta**: https://unsignedmind.github.io/infinity-chess-beta/. Sie hat eigene Spielstände, einen
eigenen Offline-Speicher und lässt sich neben der veröffentlichten App installieren.

Zum Übernehmen ersetzt dieser Ordner `infinity-chess/`, die Pfade in `.github/workflows/infinity-chess.yml` werden
angepasst und `npm run release` läuft einmal. Name und Speicher richten sich nach dem Ordner, am Code ändert sich nichts.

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

Danach committen. GitHub Pages liefert den Stand auf `main` direkt aus. **Ohne `npm run release` bekommen
installierte Apps die Änderung nicht**, die CI schlägt dann fehl.

## Aufbau

```
index.html      Gerüst aller Bildschirme
sw.js           Service Worker: offline und Updates
styles/         ein Stylesheet je Bereich, Reihenfolge wie in index.html
src/
  main.js       Einstieg
  router.js     Bildschirme und Wege dazwischen
  features/     je Bereich ein Ordner: partie, rueckblick, raetsel, einrichten, archiv, statistik, …
  ui/           gemeinsame Teile der Oberfläche: Brett, Figuren, Aktionsleiste, Overlay
  i18n/         Deutsch und Englisch
  state/        gemeinsamer Zustand und einziger Zugang zum localStorage
  data/         Tagesrätsel und Startstellungen
  engine/       Spielregeln und Bot, ohne DOM, läuft auch im Worker
  lib/          kleine Helfer
tests/          Tests mit node:test
tools/          Entwicklungsserver und Release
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
