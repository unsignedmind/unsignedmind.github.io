# Infinity Chess React Beta

Schach auf einem Brett ohne Rand, als installierbare Web-App mit React, TypeScript und Vite:
https://unsignedmind.github.io/infinity-chess-react-beta/

Die Neufassung von `../infinity-chess/` mit gleichem Aussehen und Verhalten. Name, Spielstände und Offline-Speicher sind
eigene, beide Apps lassen sich nebeneinander installieren. Warum sie so gebaut ist und wo sie bewusst abweicht, steht in
[MIGRATION.md](MIGRATION.md).

## Entwickeln

```sh
npm install
npm run dev      # http://localhost:5173/, Änderungen erscheinen sofort
npm start        # gebaute App unter http://localhost:8080/infinity-chess-react-beta/, samt den Nachbar-Apps
npm run check    # Lint, Format, Typen, Tests und Release-Stand prüfen
```

`/?feldprobe` zeigt im Entwicklungsserver das Spielfeld in vielen Zuständen ohne laufende Partie. Der Service Worker ist
lokal aus. Mit `npm start` und `/infinity-chess-react-beta/?sw` lässt er sich testen.

## Veröffentlichen

```sh
npm run release  # bauen, Version, Dateiliste und Prüfsummen schreiben
npm run check
```

`index.html`, `sw.js`, `manifest.webmanifest` und `app/` sind erzeugt und werden mit eingecheckt, GitHub Pages liefert den
Stand auf `main` direkt aus. Nie von Hand ändern. **Ohne `npm run release` bekommen installierte Apps die Änderung nicht**,
die CI schlägt dann fehl.

Bringt der Stand etwas, das Spieler bemerken, vorher einen Eintrag in `src/data/neuigkeiten.js` anhängen. Nach dem Update
zeigt die App alle Einträge, die auf dem Gerät noch nicht zu sehen waren.

## Speicher und Vorsätze

Alle Apps liegen auf derselben Domain und teilen sich localStorage und Caches. `fassung.config.js` gibt deshalb jedem
Ordner eigene Vorsätze, ein unbekannter Ordnername bricht den Build ab:

| Ordner                      | localStorage            | Cache            |
| --------------------------- | ----------------------- | ---------------- |
| `infinity-chess-react-beta` | `react-beta-infinity-…` | `react-beta-ic-` |
| `infinity-chess`            | `infinity-…`            | `ic-`            |

Kein Vorsatz darf mit dem einer anderen App beginnen, `tests/release.test.js` prüft das. Schlüssel und Formate sind
dieselben wie in `../infinity-chess/` und dürfen sich nicht ändern, sie stehen in den Browsern der Spieler. Die Liste steht in
`src/state/speicher.ts`.

## Zur Haupt-App machen

1. Den Inhalt dieses Ordners anstelle des heutigen nach `infinity-chess/` legen, auch die Dateien mit Punkt am Anfang.
2. Den Namen in `package.json` ändern und diese README samt Adresse anpassen. In `.github/workflows/infinity-chess.yml` den
   alten Ordner streichen.
3. In `src/data/neuigkeiten.js` einen Eintrag anhängen, wenn Spieler den Wechsel bemerken sollen.
4. Dort `npm install`, `npm run release` und `npm run check` ausführen.

Der Ordnername schaltet Name und Vorsätze um, mehr ist im Code nicht zu ändern. Die Spielstände der heutigen App bleiben,
installierte Apps bekommen die neue Fassung als gewöhnliches Update. Spielstände der React-Beta wandern nicht mit.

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
`src/data/figuren.js`. Farben gehören deshalb als Variable in die Stylesheets, nicht als fester Wert. `tests/shop.test.js`
prüft, ob alles lesbar bleibt.

## Ton

Alle Klänge entstehen mit Web Audio in `src/ui/klaenge.js`, es gibt keine Dateien. Welcher Zug wie klingt, steht in
`src/ui/zugklang.js`. Abgespielt wird über `src/ui/ton.ts`, immer dort, wo etwas geschieht, nie beim Zeichnen oder in Effekten.

## Erfolge

`src/data/erfolge.js` legt Texte, Bedingungen, Mindest-Elo und Stufen fest, `src/data/abzeichen.js` die Motive. Was in einer
Partie geschehen ist, liest `src/engine/merkmale.js` aus der fertigen Partie. Ein neuer Erfolg braucht in
`tests/erfolge.test.js` eine Partie, die ihn verdient, und eine, die knapp daneben liegt.

## Online

Modell, Abläufe und Einrichtung stehen in [ONLINE.md](ONLINE.md). Die Tests in `tests/emulator/` brauchen Java und laufen mit
`npm run test:emulator`, nicht mit `npm run check`.

## Aufbau

```
fassung.config.js   Name und Vorsätze je Ordner
src/                Quellen
  main.tsx          Einstieg, die Reihenfolge beim Start
  App.tsx           Rahmen, Bildschirm der offenen Route und Dialoge
  routen.tsx        je Route Verhalten und Bildschirm
  features/         je Bereich ein Ordner: Aktionen (.ts) und Bildschirme (.tsx)
  ui/               gemeinsame Komponenten: Rahmen, Spielfeld, Brett, Figuren, Dialog, Ton
  coach/            Tipps und Kommentare, gemeinsam für Partie und Rätsel
  router.ts         Wege zwischen den Bildschirmen
  online/           Konto und Partien im Netz, Firebase nur in online/firebase/
  stand/            gespeicherte Stände samt Regeln: Kronen, Elo, Statistik, Archiv, Erfolge, Rätsel, Lernen
  i18n/             Deutsch und Englisch
  state/            Lager, Typen, Stellungen und einziger Zugang zum localStorage
  rechner/          Web Worker für Bot und Coach
  data/             Tagesrätsel, Startstellungen, Figuren, Bots samt Sprüchen und Waren des Shops
  engine/           Spielregeln und Bot, ohne DOM
  lib/              kleine Helfer
  styles/           ein Stylesheet je Bereich, Reihenfolge wie in main.tsx
  sw.js             Vorlage des Service Workers
  statisch/         unverändert ausgelieferte Dateien
tests/              Tests mit node:test
tools/              Server, Release, Manifest, Elo-Messung und Strategie-Aufgaben
index.html sw.js manifest.webmanifest app/    erzeugt von npm run release
```

Regeln, die `tests/projekt.test.js`, ESLint und TypeScript prüfen:

- Importe zeigen in der Liste oben nur nach unten, mit Dateiendung. Zyklen gibt es nicht.
- `engine/` greift nicht auf die Seite zu.
- Stellungen ändern sich nie, ein Zug ergibt mit `nachZug` eine neue. Beim Entwickeln und in den Tests sind alle Werte in den
  Lagern eingefroren.
- Aktionen stehen ohne React in `.ts`, damit die Tests sie direkt laden.

## Zustand

Zustand liegt in kleinen Lagern (`state/lager.ts`), je Bereich eins: Partie, Vorlieben, Tisch (Auswahl, Bewegung, Rat), Uhr,
Rätsel, Rückblick, Route, Dialog. Was nur ein Bereich braucht, aber den Wechsel des Bildschirms überlebt, steht in einem Lager
in seinem Ordner unter `features/`.

- Nur Aktionen ändern Lager. Komponenten lesen mit `useLager` und ändern beim Zeichnen und in Effekten nichts.
- `waehle` in `useLager` liefert vorhandene Werte, nie neue Objekte. Abgeleitetes danach berechnen, etwa mit `partieAnsicht`.
- Dauerhaftes (`stand/`) liegt in `baueSpeicherstand`: geprüft beim Laden, frisch gelesen vor jeder Änderung, abgeglichen mit
  anderen Tabs. Die laufende Partie schreibt `sichern()`, und zwar nur, wo es ausdrücklich steht.
- Wer auf den Rechner wartet, fragt danach mit einem `Gilt` aus `lib/lauf.ts`, ob die Antwort noch gebraucht wird, und liest
  den Zustand neu.
- Zufall und Ton gehören in Aktionen, sonst spielt sie StrictMode doppelt.

Namen und Kommentare im Code sind deutsch. Texte stehen als `L('deutsch', 'englisch')` an Ort und Stelle, nie in Konstanten,
die schon beim Laden ausgewertet werden.
