# Infinity Chess Beta

Die Beta für den Online-Multiplayer: https://unsignedmind.github.io/infinity-chess-beta/

Grundlage ist die App in `../infinity-chess/` (Stand `210ed1e`). Anders als eine mit `npm run beta` erzeugte Beta liegen die Quellen
hier: **Entwickelt wird in diesem Ordner, `../infinity-chess/` bleibt unverändert. Dort jetzt nicht `npm run beta` ausführen, das
ersetzt diesen Ordner ganz.** Name, Spielstände und Offline-Speicher sind eigene, beide Apps lassen sich nebeneinander installieren.

Bis Januar 2027 lief hier eine Fassung ohne Framework. Was sich geändert hat, warum, und wie man zurückkommt, steht in
[MIGRATION.md](MIGRATION.md).

## Entwickeln

```sh
npm install
npm run dev      # http://localhost:5173/, Änderungen erscheinen sofort
npm start        # gebaute App unter http://localhost:8080/infinity-chess-beta/, samt Nachbarordnern
npm run check    # Lint, Format, Typen, Tests und Release-Stand prüfen
```

`/?feldprobe` zeigt im Entwicklungsserver das Spielfeld in vielen Zuständen ohne laufende Partie. Der Service Worker ist
lokal aus. Mit `npm start` und `/infinity-chess-beta/?sw` lässt er sich testen.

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

`icon-192.png`, `icon-512.png`, `apple-touch-icon.png` und `src/main.js` gehören nicht zum Build. Die Adressen stammen aus der
Fassung ohne Framework und stehen noch in alten Link-Vorschauen und zwischengespeicherten Seiten, deshalb bleiben sie.

## Zur Haupt-App machen

1. Hat sich `../infinity-chess/` seit `210ed1e` geändert, diese Änderungen zuerst hier übernehmen:
   `git diff 210ed1e main -- infinity-chess`.
2. Den Ordner ersetzen, im Ordner darüber:

   ```sh
   git rm -rq infinity-chess && rm -rf infinity-chess
   git mv infinity-chess-beta infinity-chess
   ```

3. Diese README wieder auf die Haupt-App umstellen (Name, Adressen, Abschnitt zur Beta: `git show 210ed1e:infinity-chess/README.md`)
   und einen Eintrag in `src/data/neuigkeiten.js` anhängen.
4. In `infinity-chess/` `npm install`, `npm run release` und `npm run check` ausführen, dann nach `main` mergen.

**Die Spielstände der Haupt-App bleiben.** Der Ordnername schaltet Name und Vorsätze um, mehr ist im Code nicht zu ändern. Schlüssel
und Formate sind dieselben, neue Felder fehlen in alten Ständen einfach. Installierte Apps bekommen die Fassung als gewöhnliches Update.
Wer sich dort zum ersten Mal anmeldet, nimmt seine Stände ins Konto mit.

Was nicht mitkommt: Gast-Stände der Beta, ihre Anmeldung und Einladungslinks auf ihre Adresse. Das Online-Konto ist in beiden dasselbe,
was Tester dort sammeln, bleibt also.

## Speicher und Vorsätze

App und Beta liegen auf derselben Domain und teilen sich localStorage und Caches. `fassung.config.js` gibt deshalb jedem
Ordner eigene Vorsätze, ein unbekannter Ordnername bricht den Build ab:

| Ordner                | localStorage      | Cache      |
| --------------------- | ----------------- | ---------- |
| `infinity-chess`      | `infinity-…`      | `ic-`      |
| `infinity-chess-beta` | `beta-infinity-…` | `beta-ic-` |

Die Vorsätze der Beta sind dieselben wie bei den früheren Betas in diesem Ordner. Eine noch installierte aktualisiert sich deshalb wie
gewohnt, räumt deren alte Caches auf und behält ihre Spielstände. Firebase speichert die Anmeldung dagegen je Domain: Dort trennt der
Name der Firebase-App in `src/online/firebase/app.ts` beide voneinander.

Kein Cache-Vorsatz darf mit dem einer anderen App beginnen, `tests/release.test.js` prüft das. Schlüssel und Formate stehen in
den Browsern der Spieler und dürfen sich nicht ändern. Die Liste steht in `src/state/speicher.ts`.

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
tools/              Server, Release, Manifest, Beta, Elo-Messung und Strategie-Aufgaben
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
