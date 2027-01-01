# Bindender Plan: Infinity Chess als React-App in `infinity-chess-react-beta/`

Grundlagen: `inventar.md` (= INV, Feinheiten nummeriert in INV §8), `audit.md` (= AUD, Fehler B1-B6). Alte Pfade relativ zu `infinity-chess/`, neue zu `infinity-chess-react-beta/`.
S steht fuer die Arbeitsablage der Migration, sie gehoert nicht zum Repo.
Alles in §3 ist Vertrag: Signaturen aendert nur der Fundament-Besitzer nach Ansage auf dem Board.

## 1. Zielarchitektur

### 1.1 Ordner

```
infinity-chess-react-beta/
  index.html  sw.js  manifest.webmanifest  app/     <- ERZEUGT, eingecheckt, nie von Hand aendern
  package.json  package-lock.json  README.md  .gitignore (node_modules/ .bau/)  .prettierignore  .prettierrc.json  .gitattributes
  fassung.config.js   eine Stelle fuer Name, Praefixe, Kennung (1.3)
  vite.config.js  tsconfig.json  eslint.config.js
  tools/   release.mjs server.mjs elo.mjs strategie/
  tests/   *.test.js (uebernommen) *.test.ts (neu)
  src/                <- Vite-root
    index.html        Quellseite, nur <div id="wurzel">, Platzhalter %NAME% %VERSION%
    sw.js             Vorlage
    statisch/app/     Icons (publicDir), landen in app/
    fonts/ styles/    unveraendert kopiert + styles/react.css (`#wurzel{display:contents}`, `#austitel{outline:none}`)
    lib/ engine/ data/ rechner/ state/ i18n/ stand/ router.ts coach/ ui/ features/ App.tsx routen.tsx main.tsx
```

Der Quellordner heisst `src`, damit uebernommene Tests und Tools ihre Pfade behalten. Quell- und Ausgabe-`index.html` liegen dadurch nie am selben Ort.

### 1.2 Schichten (Import nur nach links, keine Zyklen; `tests/projekt.test.ts` prueft ts/tsx/js inkl. `import()` und `import type`)

`lib < engine < data < rechner < state < i18n < stand < router.ts < coach < ui < features < routen.tsx < App.tsx < main.tsx`
(Ausnahme wie heute: engine -> lib/zufall, data -> engine/konstanten.)

- **engine, data**: byte-gleich kopiert, daneben je Datei eine `.d.ts`. Nur `engine/rechner.js` und `engine/worker.js` entfallen zugunsten von `rechner/`.
- **state**: Lager (Store) und Typen. Kennt kein React ausser `state/hooks.ts`.
- **stand**: gespeicherte Staende samt Fachlogik (Konto, Statistik, Elo, Archiv, Erfolge, Lernen, Raetsel).
- **coach**: gemeinsame Coach-Logik (Text, Tippstufen, Wende, Gewinnchance).
- **ui**: wiederverwendbare Komponenten ohne Fachablauf. **features**: Aktionen (`.ts`) und Bildschirme (`.tsx`).
- Aktionen stehen in `.ts` ohne JSX und ohne React, damit `node --test` sie direkt laedt (Node 22 entfernt Typen selbst; alle lokalen Importe **mit Endung** `.ts/.tsx/.js`).
- ESLint erzwingt: `engine.mach|gibAuf|einigeRemis` nur in `state/stellung.ts`, `stand/archiv.ts` (Nachspielen auf eigener Kopie) und `features/lernen/`; `dangerouslySetInnerHTML` nur in `ui/Svg.tsx`; kein `innerHTML`, `getElementById`, `querySelector` ausser in `ui/` an einer eigenen ref und `main.tsx`. engine ohne Browser-Globals wie heute. `react-hooks` recommended.

### 1.3 Fassung, Build, Release

Versionen (npm geprueft): react/react-dom 19.3.1, embla-carousel 8.6.0 (einzige Laufzeitpakete); vite 8.4.6, @vitejs/plugin-react 6.4.0, **typescript 6.0.3** (nicht 7: typescript-eslint 8.79 verlangt <6.1), typescript-eslint 8.79.0, eslint 10.17, eslint-plugin-react-hooks 7.1.1, prettier 3.10.3, globals, @types/{react,react-dom,node}. Exakt gepinnt.

```js
// fassung.config.js: der Ordnername waehlt die Fassung, unbekannter Ordner = Abbruch des Builds
export const FASSUNGEN = {
  'infinity-chess-react-beta': {
    name: 'Infinity Chess React Beta',
    standText: 'React Beta',
    speicher: 'react-beta-',
    cache: 'react-beta-ic-',
    alteCaches: [],
  },
  'infinity-chess': {
    name: 'Infinity Chess',
    standText: 'Version',
    speicher: '',
    cache: 'ic-',
    alteCaches: ['infinity-chess-'],
  }, // spaeter
};
```

- `vite.config.js`: root `src`, base `./`, outDir `../.bau`, `define: {__FASSUNG__}`; Ausgabenamen `app/start-[hash].js`, `app/teil-[hash].js`, `app/datei-[name]-[hash]`, `app/worker-[hash].js` (nie fuehrendes `_`); `assetsInlineLimit: 0`, `cssMinify: false` (CSS bleibt Byte fuer Byte), `modulePreload.polyfill: false`, `worker.format: 'es'`. Kein Code-Splitting.
- `lib/fassung.ts`: `export const FASSUNG = typeof __FASSUNG__ === 'undefined' ? {…, speicher: ''} : __FASSUNG__` (Tests laufen ohne Vite); `version()` liest `<meta name="version">`. Die Version steht bewusst nur im HTML, so aendert sich der JS-Hash nur bei Codeaenderung.
- `npm run release` = tools/release.mjs: vite build -> `.bau/`; manifest erzeugen (name, short_name, `id` `/<ordner>/`, Selbstverweis, Icons `app/…`); `sw.js` aus Vorlage + Liste `{'./', manifest, app/*}` mit SHA-256; erst nach Erfolg im Ordner **genau** `app/` ersetzen und `index.html sw.js manifest.webmanifest` ueberschreiben. Nichts anderes wird je geloescht.
- `release:check`: baut mit der Version aus der eingecheckten index.html und vergleicht alle Ausgabedateien (auch ueberzaehlige in app/).
- Cachename = `<cache><Version>-<8 Hex ueber die Dateiliste>` (AUD 24).
- `npm run check` = lint, format:check, tsc, test, release:check. `npm run dev` = vite, `npm start` = tools/server.mjs (Ausgabe unter echtem Unterpfad).
- CI: `.github/workflows/infinity-chess.yml` Pfadfilter und Matrix um `infinity-chess-react-beta` erweitern; `PRUEFEN: ${{ matrix.ordner != 'infinity-chess-beta' }}` (sonst wuerden die Schritte fuer den neuen Ordner still uebersprungen).

### 1.4 Service Worker und Updates

`src/sw.js` = heutige Logik ohne `/v/<zeit>/`: Installation ganz oder gar nicht mit `integrity` + `cache:'reload'`; `activate` loescht nur Caches mit eigenem Praefix, legt Marker `aktualisiert` an, `clients.claim`; Nachricht `'aktivieren'` -> skipWaiting; Navigation -> `./`; sonst Cache, dann Netz. `alteCaches` leer -> kein automatisches skipWaiting.
Worker: `new Worker(new URL('./worker.ts', import.meta.url), {type:'module'})`, gehashter Name, keine Sonderadresse mehr.
Update-Ablauf: §4.4. Lokal aus, ausser `?sw` (wie bisher).

## 2. Store

### 2.1 Grundbaustein (`state/lager.ts`, `state/hooks.ts`)

```ts
export interface Lager<T> {
  lies(): T;
  setze(a: Partial<T> | ((z: T) => Partial<T>)): void;
  abonniere(f: () => void): () => void;
  zuruecksetzen(): void;
}
export function baueLager<T extends object>(anfang: () => T): Lager<T>; // unveraendertes Ergebnis (Object.is je Feld) meldet nicht
export function useLager<T, A>(lager: Lager<T>, waehle: (z: T) => A): A; // useSyncExternalStore
```

- `waehle` liefert nur vorhandene Referenzen oder primitive Werte, **nie** neue Objekte/Arrays (sonst Endlosschleife); Abgeleitetes per `useMemo` oder reiner Funktion danach.
- Mehrere kleine Lager statt eines grossen. Mehrere `setze` in einer Aktion ergeben ein Rendern (Spike: auch nach `await`).
- In DEV und Tests friert `setze` Werte tief ein: wer eine Stellung veraendert, faellt sofort auf.
- Aendern duerfen nur Aktionen. **Render und Effekte veraendern keinen Lagerzustand.** Effekte nur fuer Fokus, Scroll, Messen, Dialog, Embla, native Listener.

### 2.2 Typen (`state/typen.ts`)

```ts
export type Seite = 0 | 1;
export type Modus = 'klassisch' | 'zufall' | 'armee' | 'blind' | 'sonder';
export type { Stellung, Zug, Feld, Ausgang } from '../engine/index.js'; // engine/index.d.ts, alles readonly
// Stellung {f{k,n,l,p}, b, turn, start, hand, max, quiet, blind, auf?}; Zug {from,to,t,w?}; from -1 setzen, -2 aussetzen; Ausgang {sieger: -1|0|1, grund?}
export interface Einstellung {
  sp: 1 | 2;
  art: Modus;
  n: 5 | 6 | 7;
  elo?: number;
  level?: number;
  gewertet?: boolean;
  start: Seite;
  zeit: number;
  hilfe: boolean;
  wahl?: boolean;
  zoom?: boolean;
}
export interface LetzterZug {
  from: number;
  to: number;
  t: number;
}
export interface Verlaufseintrag {
  g: Stellung;
  letzt: LetzterZug | null;
  weg: Weg;
}
export type Weg = readonly [readonly number[], readonly number[]];
export interface Partie {
  // unveraenderlich; Felder wie INV 3.2, fehlende bleiben fehlend
  g: Stellung;
  o: Einstellung;
  hist: readonly Verlaufseintrag[];
  letzt: LetzterZug | null;
  weg: Weg;
  da?: boolean;
  decke?: 'gib' | 'auf' | null;
  aus?: string;
  bereit?: boolean;
  gezaehlt?: boolean;
  pid?: number | null;
  variante?: boolean;
  zurueck?: boolean;
  verloren?: boolean;
  remisBei?: number | null;
  wertung?: { vor: number; nach: number } | null;
  kronen?: Lohn | null;
  erfolge?: Erfolgsbuchung | null;
}
export interface Vorlieben {
  coach?: boolean;
  warn?: boolean;
  koord?: boolean;
  sprueche?: boolean;
  zoom?: boolean;
  rzoom?: boolean;
  rhilfen?: boolean;
  armeen?: Record<string, number[]>;
  sek?: number;
  mitzeit?: boolean;
  gewertet?: boolean;
}
export interface Bewegung {
  nr: number;
  to: number;
  d: readonly [number, number] | null;
  lang?: boolean;
  opfer?: number;
}
export interface Rat {
  m: Zug;
  statt: { m: Zug; w?: number; ges?: number; antwort: Zug | null } | null;
  stufe: number;
  zu?: boolean;
}
export interface Blasentext {
  titel: string;
  text?: string;
}
export interface Auswahl {
  auswahl: number | null;
  blick: number | null;
  probe: number | null;
}
export interface Raetsel {
  tag: number;
  typ: 'kurz' | 'lang' | 'partie';
  n: number;
  rest: number;
  g: Stellung;
  weg: Weg;
  letzt: Zug | null;
  zustand: 'spiel' | 'geloest' | 'falsch';
  verloren: boolean;
  hilfe: number;
  versuch: number;
  hist: readonly { g: Stellung; weg: Weg; letzt: Zug | null; rest: number; zug: LetzterZug }[];
  rat: Rat | null;
  kommentar: Blasentext | null;
  sucht: boolean;
  wendeSucht: boolean;
  warum: string | null;
  zu: boolean;
  kronen: number;
  erfolg: Stufe | null;
  konfetti: readonly Konfettistueck[];
}
export interface Rueckblick {
  q: Spielverlauf;
  archiv: number;
  pos: readonly { g: Stellung; h: number; m: LetzterZug | null }[];
  ana: readonly Analysepunkt[];
  i: number;
  alt: number | null;
  vorher: boolean;
  wende: number;
  fertig: boolean;
  start: boolean;
  sieger: -1 | 0 | 1;
  hell: readonly number[];
}
```

(`Spielverlauf = Pick<Partie,'g'|'o'|'hist'|'letzt'|'weg'|'variante'|'zurueck'|'wertung'>`; `Raetsel.nr` entfaellt, siehe 2.5.)

### 2.3 Lager und Herkunft aller alten `state`-Felder

| Lager (Datei in `state/`)            | Inhalt                                                                                                               | ersetzt                                                                             |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `partieLager` (partie.ts)            | `{partie: Partie}`                                                                                                   | `state.partie` ohne Vorlieben                                                       |
| `vorliebenLager` (partie.ts)         | `{v: Vorlieben}` Anfang `{warn:true, armeen:{}}`                                                                     | `partie.{coach,warn,koord,sprueche,zoom,rzoom,rhilfen,armeen,sek,mitzeit,gewertet}` |
| `tischLager` (tisch.ts)              | `Auswahl & {hand, bewegung, endeZu, konfetti, rat, kommentar, ratSucht, wendeSucht, botDenkt, spruch: string\|null}` | gleichnamige Felder, `animation`->`bewegung`, `#spruch`-DOM                         |
| `uhrLager` (uhr.ts)                  | `{laeuft, restMs, vorMs: number\|null}`                                                                              | `vorbereitung`->`vorMs`, Modulvariablen in uhr.js                                   |
| `raetselLager` (raetsel.ts)          | `{r: Raetsel\|null, wahl: {auswahl, blick}, bewegung}`                                                               | `state.raetsel`, **eigene** Auswahl und Bewegung (B1)                               |
| `rueckblickLager` (rueckblick.ts)    | `{r: Rueckblick\|null, bewegung}`                                                                                    | `state.rueckblick`                                                                  |
| `routeLager` (route.ts)              | `{route, vorher, nr, richtung:'vor'\|'rueck'\|null, fokus, herkunft:'partie'\|null, archivVon}`                      | `bildschirm`, Variablen in router.js                                                |
| `dialogLager` (dialog.ts)            | `{offen: Partial<Record<'opt'\|'frage'\|'erfolg'\|'neues'\|'inst', true>>, frage: Frage\|null, erfolgId}`            | DOM-`open`, `beiJa`                                                                 |
| `einkaufLager` (features/einrichten) | `{einkauf: …\|null}`                                                                                                 | `state.einkauf`                                                                     |

- **Entfaellt/abgeleitet**: `kneift` (lokal in `Spielfeld`), `lauf`, `ratNr`, `sprungNr`, `r.nr`, `gefeiert` (Konfetti entsteht in der Aktion), Ziel-/Bedrohtfelder, alle Texte, `pausiert()`, `darfZoom`, `istBot` usw. = reine Funktionen `(partie, …)` in `state/abfragen.ts`.
- **Modulzustand der Features** wird je ein eigenes Lager im Feature, wenn er Routenwechsel ueberlebt (Kalender, Shop-Regal/Ware, Formular einrichten, Elo-Brett, Uebungslaeufe, Installation, Update), sonst `useState`.
- `sichern()` in state/partie.ts schreibt `{...vorlieben, ...partie}` nach `infinity-schach-2`, ausdruecklich aufgerufen wie heute (nicht bei jedem `setze`). Unbekannte Felder bleiben in `partie` erhalten. `setzePartie(aenderung: Partial<Partie>)` als Kurzform.

### 2.4 Speicher (`state/speicher.ts`, `stand/*`)

Schluessel und Formate unveraendert (INV 3.3), Praefix aus `FASSUNG.speicher`. Ergaenzung:

```ts
export function baueSpeicherstand<T>(o: {
  schluessel: string;
  ersatz: () => T;
  pruefe: (x: unknown) => T | null;
}): Speicherstand<T>;
interface Speicherstand<T> extends Pick<Lager<{ wert: T }>, 'abonniere'> {
  lies(): T;
  aendere(f: (alt: T) => T): T;
  lade(): void;
  warDa(): boolean;
}
export const useStand: <T, A>(s: Speicherstand<T>, waehle: (w: T) => A) => A;
```

- `lade()` im Startschritt, nicht beim Import. `aendere` liest vorher frisch (B5); liefert der Speicher nichts, ist er gesperrt oder schlug der letzte Schreibversuch fehl, gilt der Wert im Arbeitsspeicher. Ein `storage`-Listener ruft `lade()` fuer fremde Aenderungen an Staenden. Die laufende Partie wird **nicht** abgeglichen (letzter Schreiber gilt, wie heute).
- `pruefe` je Schluessel (B4): Form pruefen, unbrauchbare Archiveintraege einzeln verwerfen, sonst Ersatz. Geschrieben wird erst bei der naechsten Aenderung. Partie gueltig: `b` Laenge n², `f`, `hand`, `max`, `o.sp/art/n`; fehlendes `hist/weg/letzt` -> leer; `hist`-Eintraege pruefen, sonst Partie mit leerem Verlauf.
- **Beim Start fuer neue Nutzer nichts schreiben**, ausser `infinity-neuigkeiten` wie heute (INV 3.3, 8.3).

### 2.5 Unveraenderliche Stellungen und Abbruch

```ts
// state/stellung.ts
export function nachZug(g: Stellung, m: Zug): Stellung; // kopie, dann mach
export function aufgegeben(g: Stellung, p: Seite): Stellung;
export function remisVereinbart(g: Stellung): Stellung;
export function ohneAufgabe(g: Stellung): Stellung;
// lib/lauf.ts
export type Gilt = () => boolean;
export interface Lauf {
  beginne(): Gilt;
  merke(): Gilt;
  brichAb(): void;
} // beginne/brichAb machen alle frueheren Gilt ungueltig, merke nicht
export function baueLauf(): Lauf;
```

| Lauf (Besitzer)                                   | ersetzt                     | `beginne`                              | `merke`                     | `brichAb`       |
| ------------------------------------------------- | --------------------------- | -------------------------------------- | --------------------------- | --------------- |
| `botLauf` (features/partie/ablauf)                | `state.lauf`                | Bot sucht, Aussetzen                   | Remisangebot                | `brichAb()`     |
| `ratLauf` (features/partie/coach)                 | `ratNr`                     | holeRat, wendeGesucht                  | kommentiere                 | verwirfRat      |
| `raetselLauf` (features/raetsel)                  | `r.nr`, `state.raetsel===r` | eigener Zug, rwende, Start, rneu, rzur | rhilf, Kommentar, Aussetzen | Route verlassen |
| `analyseLauf`, `sprungLauf` (features/rueckblick) | `===ich`, `sprungNr`        | Analyse, springe, blaettere            | –                           | Route verlassen |

- Nach jedem `await`: `if (!gilt()) return;`, danach Zustand **neu** aus dem Lager lesen, nie die alte Referenz weiterschreiben.
- Remis (beenden.js:117) neu: `botLauf.merke()` **und** `hist.length` unveraendert **und** Route `partie` **und** `partieLaeuft`. Nicht `partie ===`: das Objekt wechselt jetzt bei jedem `setze`.
- `engine.bot` auf der Seite („Rest zufaellig") und der Rueckfall in `rechner` bekommen Kopien.
- Laeufe starten nur aus Aktionen, nie aus Effekten; damit ist StrictMode unkritisch.

### 2.6 Bewegung als Ereignis

Jede Aktion, die heute `state.animation` setzt, schreibt `bewegung: {nr: naechsteNr(), …}`; jede Stellungsaenderung ohne Animation und `leereAuswahl` setzt `bewegung: null`. Im `Brett` traegt die Figur der Zielzelle `key={nr}`, also laeuft dieselbe Zielzelle erneut, und weiteres Rendern bricht nichts ab (Spike). Beim Einhaengen merkt sich `Brett` die vorhandene `nr` (`useState(() => …)`) und spielt sie nicht ab: Rueckkehr zur Partie animiert nichts nach.
**Zufall**: Reihenfolge der `Math.random`-Aufrufe je Aktion beibehalten (Ton streut, dann Konfetti, dann Spruch), sonst weichen Sprueche im Paritaetstest ab. Konfetti daher in der Aktion wuerfeln (`wuerfleKonfetti()`), nie im Render.

### 2.7 Aktionen (Besitzerpaket in Klammern; Signaturen in §3.6)

Partie [A]: tippePartie, waehleHand, ziehe, weiter, brichAb, beginneNachVorbereitung, zieheZufaellig, nimmZurueck, setzeRest, zurWende, deckeAuf, blendeEndeAus, frageAufgeben, frageRemis, neuesSpiel, holeRat, naechsterTipp, schliesseBlase, verwirfRat, schalteCoach/Warnung/Koordinaten/Sprueche, sprich, schweig, uhrAn/uhrAus.
Raetsel/Rueckblick [B]: raetselStart, tippeRaetsel, hinweis, schalteHilfen, zurRaetselwende, nimmRaetselzugZurueck, raetselNeu, rueckblick, springe, blaettere, abHier. Lernen [C]: starteLektion, starteTraining, starteErklaerung …
Rest [D]: nochmal, sofortSpielen, beginneEinkauf, kaufe…, waehleSprache, zeigeNeuigkeiten, Installations- und Update-Automat.

## 3. Feste Schnittstellen (FUNDAMENT liefert alle; Pakete duerfen sich darauf verlassen)

### 3.0 Stand nach FUNDAMENT (gilt vor den Skizzen darunter; genaue Signaturen stehen im Code)

- **Haken**: `features/<ordner>/route.ts` exportiert feste Namen: menueHaken, einstellungenHaken, einrichtenHaken, armeeHaken, shopHaken, wareHaken, kronenHaken, partieHaken, rueckblickHaken, raetselHaken, aufgabeHaken, partienHaken, profilHaken, elokurveHaken, erfolgeHaken, regelnHaken, trainingHaken, uebungHaken, strategieHaken, lektionHaken, kapitelHaken (alle vier regeln-*).
- **routeLager** hat zusaetzlich `leiste: boolean` und `tab` (zuletzt offener Bereich). `geheZu` setzt es **vor** `verlasse`/`betrete`.
- **Tabs** nimmt die fuenf `<Tab>` als children (ui darf features nicht importieren). `ui/rahmen/bahn.ts`: `scrolleTabNachOben(route, weich?)`.
- **lib/geraet.js** (+.d.ts) statt `features/installieren/geraet.ts`: der Tonschalter in ui braucht `erkenneSystem`.
- **stand** (Speicherstaende fuer `useStand(x, (w) => w)`): `konto statistik eloWerte archiv erfolgsstand lernstand loesungen`. Abfragen nehmen den Wert als letzten Parameter oder lesen selbst: `gehoert(w, k?)`, `gewaehlt(art, k?)`, `eloStand(brett, werte?)`, `geloest(tag, l?)`, `stufeVon(id, s?)` ... `zaehle`, `pruefePartie`, `archiviere`, `verbucheNiederlage` (alt `gibAuf`): `Partie -> Partie`, der Aufrufer macht `setzePartie` + `sichern`.
- **state/bewegung.ts**: `naechsteNr()`, `wuerfleKonfetti()`. `state/partie.ts`: `setzeVorlieben`, `setzeZoom('zoom'|'rzoom', an)`. `state/raetsel.ts`: `setzeRaetsel`, `state/rueckblick.ts`: `setzeRueckblick`. Abfragen in `state/abfragen.ts` bekommen `partie` bzw. `v` uebergeben; `erlaubteZuege(partie, vorMs)`.
- **state/dialog.ts**: `bejahe()`; `frage` ohne `nein` zeigt „Abbrechen", `nein: null` keinen zweiten Knopf. `features/partie/Rueckfrage.tsx` und `features/erfolge/detail.ts` sind fertig.
- **Typen**: `Marken`, `Vorschau` aus `ui/brett/zellen.ts`; `Meldung, Aktion, Aktionsliste, BlasenInhalt, SeiteProps` aus `ui/feld/typen.ts`; `BrettProps` aus `ui/brett/Brett.tsx`. Symbole: `ui/feld/symbole.ts`.
- **Aussehen**: `wendeAussehenAn(vorschau?)`, `farbStil(w)` liefert ein style-Objekt. `figurProps(x)` macht aus einer Figur mit Vorzeichen `{t, p}`.
- **Schalter/Tonschalter** liefern nur das `<label class="schalter">`, das `div.block` setzt der Aufrufer. `Tonschalter` nimmt `text`/`klein`.
- `engine.kopie` setzt `auf: undefined`: auf `g.auf !== undefined` pruefen, nicht mit `in`.

### 3.1 Router (`router.ts`, `state/route.ts`)

```ts
export type Route =
  | 'menue'
  | 'raetsel'
  | 'shop'
  | 'profil'
  | 'einstellungen'
  | 'einrichten'
  | 'armee'
  | 'ware'
  | 'kronen'
  | 'partie'
  | 'rueckblick'
  | 'aufgabe'
  | 'partien'
  | 'elokurve'
  | 'erfolge'
  | 'regeln'
  | 'training'
  | 'uebung'
  | 'strategie'
  | 'lektion'
  | 'regeln-basis'
  | 'regeln-figuren'
  | 'regeln-modi'
  | 'regeln-hilfen';
export interface Routenhaken {
  pruefe?(): Route | false | null;
  betrete?(vorher: Route | ''): void;
  danach?(): void;
  verlasse?(): void;
  zurueck?(): Route;
}
export function geheZu(ziel: string, sofort?: boolean): void;
export function geheZurueck(): void;
export function geheUeberLink(ziel: Route): void; // data-geh: loescht herkunft, dann geheZu
export function oeffneAnleitung(): void;
export function starteRouter(haken: Record<Route, Routenhaken>): void;
export const istTab: (r: string) => boolean;
```

Ablauf in `geheZu` wie INV 1.1 Schritte 1-10, `Object.hasOwn` statt `in` (B6). `verlasse` wird weiter fuer alle anderen Routen gerufen, Haken sind idempotent. Jede Feature-Datei `route.ts` exportiert ihre Haken; `routen.tsx` (Fundament) enthaelt `HAKEN: Record<Route, Routenhaken>` und `SCHIRME: Record<Exclude<Route, Tab>, ComponentType>` und wird danach **nicht mehr** angefasst. `data-geh`/`data-zu`/`data-tab` bleiben als Attribute stehen (CSS, Tests), die Wirkung kommt aus `onClick`.

### 3.2 Rahmen (`ui/rahmen/`)

```tsx
<Bildschirm route="ware" klasse?>…</Bildschirm>      // <section class="bild [vor|rueck]" id="s-…">; partie/rueckblick/aufgabe -> id s-feld
<Tab route="shop">…</Tab>                            // <section class="tab" id="s-…" inert>, bleibt immer eingehaengt
<Kopf titel unterzeile? titelId? breit? rechts?/>    // header.kopf mit data-zu, h1 tabIndex -1; rechts Standard <span/>
<Tabs/>  <Navigation/>                                // #tabs/#bahn mit Embla, #nav; Gleitmarke --p per ref
```

Nicht-Tabs werden nur eingehaengt, solange sie offen sind (`key=route`), Tabs immer (Scrollstand, Embla). Fokus auf h1 und `scrollTo(0,0)` nach `nr`-Wechsel in **useEffect**, Dialoge oeffnen/schliessen in **useLayoutEffect**: so ist ein Dialog zu, bevor die Ueberschrift den Fokus bekommt (Spike). `.vor/.rueck` verschwindet bei `animationend` mit `target===currentTarget`. Embla: in Effekt erzeugen, `destroy` im Aufraeumen; React setzt auf `#bahn` nie `style`.

### 3.3 Spielfeld und Brett (`ui/feld/`, `ui/brett/`)

```ts
interface BrettProps { g: Stellung; marken: Marken; bewegung: Bewegung | null; aufTipp?(s: number): void }
interface Marken { ziel?: ReadonlySet<number>; droht?: ReadonlySet<number>; versteckt?: Seite|null; blick?: number|null; wahl?: number|null; probe?: Vorschau|null; rat?: {from:number;to:number}; statt?: readonly number[]|null; letzt?: {from:number;to:number}|null }
interface Vorschau { g: Stellung; feld: number; schlag: ReadonlySet<number>; zug: ReadonlySet<number>; deckt: ReadonlySet<number> }
type Meldung = readonly [titel: string, unterzeile: string];
interface SeiteProps { q: Seite; g: Stellung; name: string; an?: boolean; hand?: number; dran: boolean; weg?: readonly number[]; gesichtVon?: Einstellung; versteckt?: boolean; aufHand?(t: number): void }
interface Aktion { id: AktionsId; text: string; zu?: boolean; haupt?: boolean; symbol?: AktionsId|'zoomrein'; tut(): void }
type Aktionsliste = readonly (Aktion | false | null | undefined)[];
interface BlasenInhalt { titel: string; text?: ReactNode; fuss?: string; knopf?: AktionsId; zu?(): void }
interface SpielfeldProps {
  titel: string; unterzeile: string; kopfknopf?: ReactNode; klasse?: string;   // 'vorlauf zweizeilig' | 'ra' | 'rb'; kneifbar/kneift setzt Spielfeld selbst
  brett: BrettProps;
  zoom: { laeuft: boolean; darf: boolean; an: boolean; setze(an: boolean): void; gesperrt: Meldung } | null;  // null: kein Zoom, kein Pinch
  seiten: readonly [SeiteProps, SeiteProps]; spruch?: string|null; overlay?: ReactNode;
  vor?: ReactNode;          // #vorb, #uhr (zwischen #s0 und #status)
  meldung: Meldung | null;  // null versteckt #status
  lohn?: ReactNode;         // #erfolgzeile, #lohn, direkt benachbart
  blase: BlasenInhalt | null; tafel?: ReactNode; aktionen: Aktionsliste }
<Overlay klasse="decke|sieg|verloren|remis" bild titel text knoepfe={[{text,tut,haupt?}]} konfetti?/>   // #aus; setzt beim Einhaengen Fokus auf #austitel (tabIndex -1)
```

- DOM-Reihenfolge in `#spiel` exakt: `.gegner(#s1,#spruch) .feld(#brett,#aus) #s0 #vorb #uhr #status #erfolgzeile #lohn #rat #tafel #aktion` (INV 5.1). Live-Regionen (`#status #spruch #rat>div #lohntext`) bleiben eingehaengt und werden per `hidden` geschaltet, andere Teile duerfen fehlen.
- `Brett` leitet `weit`, Klassen `raus/rein` (nur gleiches Feld, nie nach Pinch) und Koordinaten (Vorliebe) selbst ab; `Zelle` ist `memo` mit fertigen Strings als Props. Zellmarken als reine Funktion `zellen(g, marken, weit)` in `ui/brett/zellen.ts` (getestet).
- Pinch als Hook `useKneifen` im Spielfeld: native Listener `passive:false`, `touchmove/end/cancel` an den beruehrten Elementen, Transform per ref (INV 5 „Pinch").
- `Blase` misst in useLayoutEffect den Knopf aus der Aktionsleiste (`--zeig`); nach Kreuz Fokus auf diesen Knopf, sonst h1. Knopf-`key` = id, dadurch bleibt Fokus gratis.

### 3.4 Kleine Bausteine (`ui/`)

```tsx
<SvgText klasse viewBox inhalt beschriftung?/>  // einzige Stelle mit dangerouslySetInnerHTML, nur fuer Konstanten aus data/ und bilder.ts
<Figur t p satz? klasse?/>  <MiniBrett n b klassen? satz?/>  <ModusBild art/>   // ohne satz folgt Figur dem aussehenLager
<Gesicht o/>  <Abzeichen id stufe/>  <Plakette stufe/>  <Balken ist ziel/>  <Muenze/>  <Zahlen werte={[[bez,wert]]}/>  <Kontoknopf/>  <Pfad d klasse?/>
<Dialog name="opt" titelId klasse?>…</Dialog>   // <dialog id={name}>, showModal/close aus dialogLager, Backdrop und Escape -> schliesse(name)
<Schalter id text klein? an setze/>  <ErfolgHinweis neu/>  <Tonschalter/>  <Fehlergrenze/>  useHeute(): number  mitAutofokus (ref-Callback, setzt Attribut)
```

`state/dialog.ts`: `oeffne(name)`, `schliesse(name)`, `frage({titel, text, ja, nein?: string|null, danach?})`, `beimSchliessen(name, f)` (fuer `neues`: merke). `fja` = erst schliessen, dann `danach()`; oeffnet das eine Folgefrage, bleibt der Dialog offen und wechselt den Inhalt.

### 3.5 Sprache, Ton, Rechner, Aussehen

```ts
// i18n/sprache.ts: L<T>(de: T, en: T): T; NAME, AKK, MODI, STUFE, RTYP, DU, LOC (lebende Bindungen); sprache(): 'de'|'en'; setzeSprache(s); useSprache()
// ui/ton.ts: spiele(name, o?), spieleZug(g, m, lang?), spieleEnde(e, gegenBot, mitZug?), tonAn(), schalteTon(an), starteTon(), useTon()
// rechner/rechner.ts
export function rechne<F extends Rechenart>(
  fn: F,
  ...args: Parameters<Engine[F]>
): Promise<ReturnType<Engine[F]>>; // Rechenart = bot|verdeckt|rate|beurteile|beste|raetselantwort|remisAntwort
// ui/aussehen.ts: wendeAussehenAn(vorschau?: Ware)  — Farben auf <html>, theme-color, aussehenLager.figuren
```

- `App` abonniert die Sprache, alles darunter rendert neu. Deshalb `memo` nur fuer Komponenten, die keinen Text selbst bilden, oder mit `useSprache()`. **Nie `L()` oder Tabellen beim Modulladen auswerten.** `englisch.js`/`seitentexte.js` entfallen; die Texte aus index.html werden mit genau ihrer heutigen Uebersetzung zu `L(de, en)`.
- `rechne` stellt den Auftrag **synchron** ein (FIFO: Kommentar vor Botzug). Ein Worker. Protokoll `{nr, fn, args}` -> `{nr, r}` | `{nr, fehler}`. Bei `fehler`: einmal auf der Seite mit Kopien wiederholen, dann `reject`. `onerror`: Worker weg, offene Auftraege auf der Seite (B3). Aufrufer fangen ab: Bot -> zufaelliger erlaubter Zug; Coach -> Suche beenden; Raetselantwort -> eigenen Zug zuruecknehmen; Analyse -> zurueck. Nichts bleibt haengen.

### 3.6 Querverweise zwischen Paketen (Fundament legt Dateien als Platzhalter mit diesen Signaturen an, der Besitzer fuellt sie)

```ts
features/partie/neu.ts [A]          neuesSpiel(o: Einstellung, armeen?: number[][]): void
features/partie/rueckfrage.ts [A]   nachRueckfrage(fn: () => void): void
features/partie/ablauf.ts [A]       weiter(): void;  brichAb(): void
features/partie/coach.ts [A]        verwirfRat(): void
features/rueckblick/analyse.ts [B]  rueckblick(q?: Spielverlauf, archiv?: number): void
features/erfolge/detail.ts [B]      oeffneErfolg(id: string): void
features/einrichten/einrichten.ts [D]  nochmal(): void
features/update/neuigkeiten.ts [D]  zeigeNeuigkeiten(): void
features/update/update.ts [D]       starteUpdate(): void;  features/installieren/installieren.ts [D]  starteInstallieren(): void
```

Dazu je Route ein Platzhalter-Bildschirm und je Dialog/Banner eine Komponente, die `App.tsx` schon einbindet: `features/partie/Optionen.tsx, Rueckfrage.tsx` [A], `erfolge/ErfolgDialog.tsx` [B], `update/NeuesDialog.tsx, UpdateBanner.tsx`, `installieren/InstallDialog.tsx` [D].

## 4. Ablaeufe mit fester Reihenfolge

### 4.1 Start (`main.tsx`, synchron bis Schritt 9)

1. Alle Styles in der Reihenfolge von index.html:22-43, danach `react.css`.
2. `ladeStaende()` (alle `stand/*`), Sprache, `html.lang`.
3. `wendeAussehenAn()` vor dem ersten Rendern (kein Aufblitzen).
4. Erfolge nachholen, nur wenn kein Erfolgsstand da war (INV 8.3; vor jedem Rendern).
5. `ladeSpielstand()`: Partie lesen, pruefen, Altstand wandeln, `da/gezaehlt` nachtragen, ggf. archivieren; Partie bereits zu Ende -> Konfetti wuerfeln.
6. `starteRouter(HAKEN)`, `geheZu(hash || 'menue', true)`.
7. `zeigeNeuigkeiten()` **vor** 8, damit eine Partie mit Zeitlimit wartet; bei vorhandenem Spielstand ohne `await`.
8. Wenn `partie.da`: `weiter()` (auch wenn eine andere Route offen ist).
9. `createRoot(#wurzel).render(<StrictMode><App/></StrictMode>)`.
10. `starteTon()`, `starteInstallieren()`, `starteUpdate()`, `storage`-Listener. (`beforeinstallprompt` wird schon als erstes in main registriert.)

### 4.2 Nach einem Zug (`ziehe(m, hinweis?)`)

1. `kommentieren = !hinweis && willKommentieren(m)` (vor 2). 2. Nicht Bot: `verwirfRat()`. 3. `leereAuswahl`.
2. Aus alter Partie rechnen: `hist+{g,letzt,weg}`, Meldung `aus`, `bewegung` (weglauf mit **alter** Stellung), `weg`.
3. `spieleZug(alteStellung, m)`. 6. `g = nachZug(alt, m)`, `letzt`, `decke` (Blind zu zweit).
4. `partie = archiviere(pruefePartie(zaehle(partie)))`: reine Kette, jede Funktion nimmt und liefert `Partie` und schreibt nur ihren eigenen Stand. Reihenfolge zwingend.
5. Bei Sieg Konfetti wuerfeln. 9. Ein `setze` je Lager, `sichern()`.
6. `spieleEnde` falls zu Ende; `sprich()`. 11. `kommentiere(vorher, m)` **vor** 12. `weiter()`.

### 4.3 `weiter()`, Uhr, Vorlauf

1. Ende oder Decke -> `uhrAus`. 2. Zeitlimit, aufgestellt, nicht `bereit` -> Vorlauf 5000 ms (100-ms-Takt), danach `bereit=true`, sichern, `weiter()`.
2. Bot: wenn `botDenkt` zurueck; `gilt = botLauf.beginne()`; `rechne`; mind. 550 ms; `gilt()`; ziehen bzw. verdeckt alle setzen.
3. Nur Aussetzen moeglich: 700 ms, `gilt()`, ziehen. 5. Sonst `uhrAn`, bei „immer zeigen" `holeRat()`.
   `pausiert()` = Route≠partie ∨ document.hidden ∨ Dialog opt/frage/neues offen ∨ Decke. Der Takt (200 ms, `setInterval` im Modul, nicht im Effekt) zieht die Zeitmarke auch in der Pause nach. Nur `<Uhr/>` und `<Vorlauf/>` abonnieren `uhrLager`-Millisekunden; die Partieansicht liest daraus hoechstens `vorMs !== null`. INV 8.25-27 gilt.

### 4.4 Update

1. `register('sw.js', {updateViaCache:'none'})`; Suche bei Start, `visibilitychange`, `pageshow`, alle 15 min, hoechstens je 60 s.
2. `waiting` + Controller vorhanden + nicht weggetippt -> Banner. 3. „Spaeter" merkt sich den Worker, manuelle Suche hebt das auf.
3. „Aktualisieren": Text „Moment …", `geklickt=true`, `postMessage('aktivieren')`, Notfall-Reload nach 4 s. 5. `controllerchange`: nur mit `geklickt` neu laden, sonst Banner weg.
4. Neue Version: `aktualisiert`-Marker bzw. vorhandene Staende -> Neuigkeiten-Dialog; gemerkt erst beim Schliessen.

### 4.5 Sprachwechsel

speichern -> `setzeSprache` -> `html.lang` -> `partie.aus=''` (ohne `sichern`) -> `verwirfRat`. Alles Weitere folgt aus dem Rendern.

## 5. Arbeitspakete

**Regeln**: Gearbeitet wird gleichzeitig im selben Arbeitsbaum. Jeder aendert nur eigene Dateien. **Niemand committet, stasht, wechselt Branch oder formatiert global** (`prettier --write` nur mit eigenen Pfaden); der Orchestrator committet. Niemand ausser dem Orchestrator laesst `npm run release` laufen; zum Pruefen `npx vite build --outDir /tmp/…/<paket>` oder `npm run dev -- --port <eigener>` (A 5181, B 5182, C 5183, D 5184). Keine neuen Pakete.
**Aenderung an gemeinsamen Dateien** (alles ausserhalb der eigenen Liste): per SendMessage an `fundament` mit Datei, Signatur, Grund. Bis dahin lokal im eigenen Feature loesen. Fundament baut ein, meldet auf dem Board. CSS bleibt unveraendert; fehlt eine Regel, zuerst DOM pruefen.
`tsc`/Lint-Fehler in fremden Dateien ignorieren, eigene muessen gruen sein.

### FUNDAMENT (ein Agent, zuerst, allein)

Besitz: alles ausserhalb von `features/`, dazu `features/**` nur zum Anlegen der Platzhalter. CI-Datei.
Liefert: Geruest und Build (1.3, 1.4), engine/data/styles/fonts + `.d.ts`, lib, state, i18n, stand, router, rechner, coach, ui komplett (inkl. Brett, Spielfeld, Pinch, Overlay, Dialog, Embla), App/routen/main, Platzhalter nach 3.6, portierte Tests.
Risiken: INV 8.1-10, 28-36, 38-39, 42, 45; 5.1 (CSS-Form); Emblas Klickunterdrueckung; `autofocus` nur als Attribut.
Fertig, wenn: `npm run check` gruen; alle 24 Routen per Hash erreichbar (Umleitungen nach INV); Tabs wischbar; `/?feldprobe` in DEV zeigt `Spielfeld` mit 5/6/7-Brett, weit, Marken, Bewegung, Blase, 5 Aktionen, Overlay optisch gleich dem Original; Isolationstest (alte App, Beta, React-Beta im selben Browser: kein fremder Schluessel, kein fremder Cache); keine Konsolenfehler unter StrictMode.
Tests neu: lager, lauf, speicher (Fixtures je Schluessel, kaputte Daten, zwei Tabs, gesperrter Speicher), router (Attrappe fuer history/location), stellung (eingefroren), zellen, rechner (Attrappen-Worker: Antwort, Fehler, onerror), release (Liste vollstaendig, kein `_`, Praefixe je Ordner).

### A PARTIE (~1450 alte Zeilen)

Besitz: `features/partie/**`, `tests/{partie,uhr,beenden,bots}.test.*`.
Quellen: alle `features/partie/*.js` ausser kneifen, dazu `features/erfolge/zeile.js`.
Dateien: ablauf.ts coach.ts beenden.ts neu.ts rueckfrage.ts uhr.ts spruch.ts zufallsstart.js tippen.ts ansicht.ts (reine Ableitung `partieAnsicht(partie, tisch, vorlieben)`) route.ts PartieSchirm.tsx Ende.tsx Uhr.tsx Lohn.tsx Erfolgszeile.tsx Optionen.tsx Rueckfrage.tsx.
Risiken: INV 8.5-9, 13-17, 20-27, 40-44. `pruefeAuswahl` wird reine Funktion `gueltigeAuswahl()`; Ansicht **und** Aktionen lesen Hand/Blick/Probe nur darueber. `nimmZurueck` erhaelt `gezaehlt`/`pid`, loescht bei Aufgabe nur `g.auf`.
Abnahme: Tests mit gefaelschten Timern und Attrappen-Rechner fuer Zug->Bot, Abbruch bei Ruecknahme waehrend der Suche, Uhr-Pause, Zeitablauf mit Vorschau, Remis-Rennen, Blind-Uebergabe, Einmalzaehlung, B1, B2, B3. Szenarien: aufstellen-coach, zug-gegen-bot, zu-zweit, blind-zu-zweit, coach-tipps, coach-kommentare, zoom, aufgeben*, remis, ende-_, zeitlimit_, optionen, aufstellen-bot, blind-gegen-bot, coach-*, grosse-bretter, rueckgaengig, sonderfelder, ueber-den-rand, umwandlung-und-aussetzen, rueckfrage-neue-partie, sprache-in-partie, zoom-zwei-finger.

### B RAETSEL, RUECKBLICK, PROFIL (~1300 Zeilen)

Besitz: `features/{raetsel,rueckblick,archiv,profil,erfolge}/**`, `tests/{raetsel,rueckblick}.test.ts`.
Quellen: raetsel/{kalender,steuerung,ansicht}, rueckblick/{analyse,ansicht,blaettern,steuerung}, archiv/archiv, profil/*, erfolge/{erfolge,detail}.
Risiken: INV 8.18-20, 37, 42, 44; Raetsel verlassen = verwerfen; `rhilf` zaehlt Stufe 0->1 mit `hilfe++`, Wiederoeffnen nicht; `abHier` setzt `variante, gezaehlt`, laesst `zurueck` stehen; Rueckblick rueckwaerts ohne Ton; Fokus und Scroll bei `data-alt`/`data-i`; Overlay „Geloest" gehoert nur zu `aufgabe` (B2); Elo-Brett springt auf neueste Partie.
Abnahme: Tests fuer Loesen/Falsch/Antwort-Abbruch/Hinweisstufen/Kommentar-Rennen, Analyse-Abbruch, blaettere/springe. Szenarien: raetsel-kurz, raetsel-hinweise, kalender, rueckblick, archiv, profil-und-elo, erfolge, raetsel-partie, neuer-tag.

### C LERNEN, ANLEITUNG (~1750 Zeilen, davon 750 reiner Text/Logik)

Besitz: `features/{lernen,anleitung}/**`, `tests/{lernen,strategie}.test.*`.
Quellen: ui/lernbrett.js, lernen/* ausser stand, anleitung/anleitung.js, index.html:640-845 (regeln, training, uebung, strategie, lektion, regeln-*) samt Uebersetzungen aus englisch.js.
Gemeinsam statt doppelt: `LektionsRahmen`, `Sprechblase`, `Knopfreihe` (Knopf-`key` = `data-tu`).
Risiken: INV 8.11, 46, 47; `.welt` muss bestehen bleiben, solange dieselbe Aufgabe laeuft (`key` = Aufgabennummer, nicht Stellung), `transform` als style; Pfeile mit `key={nr}` fuer „nochmal"; `s.g` nicht mehr an Datenobjekte schreiben; Zusatzaufgabe laesst „von n" wachsen; Halten-Spiel: `halten.js` als eigene veraenderliche Spielfigur ist erlaubt, der Lagerzustand bekommt nach jedem Zug eine neue Huelle und Kopie von g; lauf ueberlebt Routenwechsel; Aufgabe laden, **dann** `geheZu`.
Abnahme: bestehende Lern-/Strategietests gruen; Szenarien: anleitung, lektion, blicktraining, strategie-uebersicht, strategie-training, strategie-<id>, lektionen-alle.

### D MENUE, EINRICHTEN, SHOP, SYSTEM (~1350 Zeilen)

Besitz: `features/{menue,einrichten,shop,einstellungen,installieren,update}/**`, `tests/{einrichten,installieren,update}.test.*`.
Quellen: menue, einrichten/_, shop/shop, sprachwahl, ton/schalter (Seite), installieren/_, update/_; index.html:313-545 (ohne profil/raetsel), 912-952.
Risiken: INV 8.23, 32, 34, 36, 41, 48, 49; Formular als Lager im Feature (kontrolliert): nicht abgeschickte Eingaben bleiben; Range live, Botwechsel bei n-Wechsel; Zahlenfeld als Text halten, erst beim Lesen klemmen 3-300; Absenden schreibt Vorlieben ohne `sichern`; Ware-Vorschau in `verlasse` zuruecknehmen; `#instselbst`/`#instschritt` benachbart; erster SW-Claim laedt nicht neu.
Abnahme: Tests fuer Formular -> `Einstellung` (alle Modi, gewertet, Zeit), Armeepreise, Kauf, Update-Automat mit SW-Attrappe, Installationsweg. Szenarien: tabs, erststart-_, einrichten, armee, shop, neuigkeiten, installieren-_, aussehen-_, partiestart-alle, tastatur-formular.

### Danach: INTEGRATION (Orchestrator bzw. ein Agent)

Alle Szenarien alt gegen neu (paketuebergreifend: alte-spielstaende, browser-zurueck, direkte-adressen, fenster-*, neu-laden, tabs-wischen, tastatur, tastatur-fokus, weniger-bewegung), Offline-/Updatetest, `release`, README, toter Code. Dann Durchsicht.

## 6. Zuordnung aller alten Dateien (F = Fundament)

| Alt (`src/`)                                                                                  | Neu                                                                                                                  | P                       |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| engine/* (18 ohne rechner, worker)                                                            | engine/* unveraendert + .d.ts                                                                                        | F                       |
| engine/rechner.js, worker.js                                                                  | rechner/rechner.ts, worker.ts                                                                                        | F                       |
| data/* (13)                                                                                   | data/* unveraendert + .d.ts                                                                                          | F                       |
| lib/elo, kronen, kurve, zufall                                                                | unveraendert + .d.ts                                                                                                 | F                       |
| lib/zeit.js                                                                                   | lib/zeit.ts + ui/useHeute.ts                                                                                         | F                       |
| lib/dom.js                                                                                    | entfaellt                                                                                                            | –                       |
| lib/embla-carousel.js                                                                         | npm embla-carousel 8.6.0                                                                                             | F                       |
| state/speicher.js                                                                             | state/speicher.ts                                                                                                    | F                       |
| state/altbestand.js                                                                           | state/altbestand.ts                                                                                                  | F                       |
| state/zustand.js                                                                              | state/{typen,partie,tisch,uhr,raetsel,rueckblick,abfragen,stellung}.ts                                               | F                       |
| main.js                                                                                       | main.tsx, App.tsx, state/partie.ts (Laden) + stand/start.ts (`ladeStaende`, nachholen, `ladeSpielstand`)             | F                       |
| router.js                                                                                     | router.ts, state/route.ts, routen.tsx, ui/rahmen/Bildschirm.tsx                                                      | F                       |
| i18n/sprache.js, format.js                                                                    | i18n/sprache.ts, format.ts                                                                                           | F                       |
| i18n/englisch.js, seitentexte.js                                                              | entfallen, Texte als L() in den Komponenten                                                                          | alle                    |
| ui/ansicht.js                                                                                 | ui/feld/Spielfeld.tsx; Vorrang entfaellt (Route entscheidet)                                                         | F                       |
| ui/brett.js                                                                                   | ui/brett/{Brett.tsx,zellen.ts}                                                                                       | F                       |
| ui/seiten.js, blase.js, aktionsleiste.js, overlay.js                                          | ui/feld/{Seite,Blase,Aktionsleiste,Overlay}.tsx                                                                      | F                       |
| ui/auswahl.js                                                                                 | state/auswahl.ts (reine Funktionen `(auswahl, g, s, zs) -> neu`)                                                     | F                       |
| ui/beschriftung.js                                                                            | ui/beschriftung.ts; `wer(o,p)`, `derBot(o,mitte?)`, `vorzeitigText(o,auf)`, `blickText(g,s)` statt Zugriff auf state | F                       |
| ui/feldnamen.js                                                                               | i18n/feldnamen.ts                                                                                                    | F                       |
| ui/figuren.js, gesicht, muenze, kennzahlen, abzeichen                                         | ui/{Figur,Gesicht,Muenze,Zahlen,Abzeichen}.tsx                                                                       | F                       |
| ui/dialog.js                                                                                  | ui/Dialog.tsx, state/dialog.ts                                                                                       | F                       |
| ui/tabs.js                                                                                    | ui/rahmen/{Tabs,Navigation}.tsx                                                                                      | F                       |
| ui/aussehen.js                                                                                | ui/aussehen.ts                                                                                                       | F                       |
| ui/synth, klaenge, zugklang                                                                   | unveraendert + .d.ts                                                                                                 | F                       |
| ui/ton.js                                                                                     | ui/ton.ts                                                                                                            | F                       |
| ui/lernbrett.js                                                                               | features/lernen/Lernbrett.tsx                                                                                        | C                       |
| features/coach/{text,tipp,wende}.js, rueckblick/chance.js                                     | coach/{text,tipp,wende,chance}.ts                                                                                    | F                       |
| archiv/daten, statistik/{daten,elo}, shop/konto, erfolge/stand, lernen/stand, raetsel/raetsel | stand/{archiv,statistik,elo,konto,erfolge,lernen,raetsel}.ts                                                         | F                       |
| erfolge/text.js                                                                               | stand/erfolgtext.ts + ui/ErfolgHinweis.tsx (`stufenText` nach stand/erfolgtext.ts)                                   | F                       |
| partie/kneifen.js                                                                             | ui/feld/useKneifen.ts                                                                                                | F                       |
| partie/rueckfrage.js                                                                          | `frage` state/dialog.ts (F); nachRueckfrage, Dialog features/partie                                                  | F/A                     |
| ton/schalter.js                                                                               | ui/Tonschalter.tsx (Optionen und Einstellungen)                                                                      | F                       |
| partie/{ablauf,beenden,coach,neu,spruch,uhr,zufallsstart}                                     | features/partie gleichnamig                                                                                          | A                       |
| partie/steuerung.js                                                                           | features/partie/{tippen,ablauf,route}.ts                                                                             | A                       |
| partie/ansicht.js                                                                             | features/partie/{ansicht.ts,PartieSchirm.tsx}                                                                        | A                       |
| partie/{ende,lohn,optionen}.js, erfolge/zeile.js                                              | Ende, Lohn, Optionen, Erfolgszeile .tsx                                                                              | A                       |
| raetsel/kalender, steuerung, ansicht                                                          | RaetselTab.tsx + kalender.ts, steuerung.ts, AufgabeSchirm.tsx                                                        | B                       |
| rueckblick/{analyse,blaettern,steuerung,ansicht}                                              | gleichnamig .ts, RueckblickSchirm.tsx                                                                                | B                       |
| archiv/archiv.js                                                                              | archiv/{PartieKarte,PartienSchirm}.tsx                                                                               | B                       |
| profil/{profil,elo,kurve}.js                                                                  | profil/{ProfilTab,EloBrett,KurveSchirm}.tsx                                                                          | B                       |
| erfolge/{erfolge,detail}.js                                                                   | erfolge/{ErfolgeSchirm,Vitrine,ErfolgDialog}.tsx, detail.ts; Nachholen -> stand/start.ts (F)                         | B                       |
| lernen/{lernen,uebung,strategie}.js                                                           | RegelnSchirm, TrainingSchirm, UebungSchirm, StrategieSchirm, LektionSchirm .tsx + uebung.ts, strategie.ts            | C                       |
| lernen/{halten,strategieaufgabe,strategietext,text}.js                                        | gleichnamig .ts                                                                                                      | C                       |
| anleitung/anleitung.js, html regeln-*                                                         | anleitung/{Kapitel,RegelnBasis,RegelnFiguren,RegelnModi,RegelnHilfen}.tsx                                            | C                       |
| menue/menue.js                                                                                | menue/MenueTab.tsx                                                                                                   | D                       |
| einrichten/{einrichten,armee}.js                                                              | {einrichten,armee}.ts, EinrichtenSchirm, ArmeeSchirm, Moduskacheln .tsx                                              | D                       |
| shop/shop.js                                                                                  | shop/{ShopTab,WareSchirm,KronenSchirm}.tsx, shop.ts                                                                  | D                       |
| sprachwahl/sprachwahl.js                                                                      | einstellungen/{EinstellungenTab.tsx,sprache.ts}                                                                      | D                       |
| installieren/{popup,bilder}.js                                                                | installieren/{installieren.ts,InstallDialog.tsx,bilder.ts}                                                           | D                       |
| installieren/geraet.js                                                                        | lib/geraet.js unveraendert + .d.ts                                                                                   | F                       |
| update/{update,neuigkeiten}.js                                                                | update/{update,neuigkeiten}.ts, UpdateBanner, NeuesDialog .tsx                                                       | D                       |
| index.html, sw.js, manifest, styles, fonts, tools                                             | §1; tools/beta.mjs entfaellt                                                                                         | F                       |
| tests/* (16 Dateien, 87 Tests)                                                                | uebernommen, Importpfade angepasst; projekt.test neu geschrieben                                                     | F, danach Paketbesitzer |

## 7. Pruefung und gewollte Abweichungen

1. Je Paket: `tsc`, ESLint, `node --test`, eigene Szenarien (`S/paritaet/README.md`: `node paritaet.mjs --base <url> --out <ordner> --only <name>*`).
2. Gesamt: alle Szenarien alt/neu, beide Sprachen, gegen den **gebauten** Stand unter echtem Unterpfad.
3. Speicher-Rundlauf: Fixtures aus der alten App laden, in der neuen spielen, `infinity-*` mit altem Code wieder lesen.
4. Offline, Update v1->v2, veraltete index.html, drei Apps nebeneinander. 5. Groesse und Startzeit gegen das Original notieren.
   **Gewollte Abweichungen** (im Vergleich nicht als Fehler werten): B1-B6 behoben; Name und Versionszeile; Menuekarte und Tabs aktualisieren sich sofort statt erst beim Betreten (INV 8.37); spaet eintreffender Coachtext bricht eine laufende Zuganimation nicht mehr ab (8.6); ein Sprachwechsel erfasst auch offenes Formular, Uebung und Lektion (INV §6 Macken; ein gerade sichtbarer Spruch bleibt); Fokus auf `#austitel`, wenn das Ergebnis erscheint (AUD 30); nach Folgefrage bleibt der Dialog offen statt kurz zu schliessen; Blattwechsel Partie->Rueckblick ohne `rein`-Zoomeffekt; Fehlergrenze mit „Neu laden" statt leerer Seite. Alles andere ist ein Fehler.

## 8. Architekturverbesserungen

**Gemacht**: getrennte Zustaende je Bereich statt eines globalen Objekts (B1, B2, AUD 1-4); reine Ableitung statt Zeichnen mit Nebenwirkung; unveraenderliche Stellungen; ein Abbruchhelfer statt fuenf Verfahren (AUD 11); Fehlerweg im Rechner (B3); gepruefte, frisch gelesene Speicherstaende (B4, B5); typisierte Routentabelle ohne Registrierung und Startreihenfolge-Fallen; gemeinsame Lektionshuelle; Coach-Bausteine in eigener Schicht; gehashte Dateien statt Import-Map, `?v=` und `/v/<zeit>/`; Cachename mit Inhaltshash; Fassung an einer Stelle; Tests fuer Ablauf, Speicher, Router, Rechner, Update.
**Bewusst nicht**: Redux, Router- oder i18n-Bibliothek, CSS-Module, Workbox, Code-Splitting; Engine nach TypeScript oder Worker-Pool; Partie- und Raetselablauf zusammenlegen (Uhr, Blind, Wertung, Zuglimit unterscheiden sich, AUD 8); Live-Abgleich einer laufenden Partie zwischen Tabs; Spielstand-Uebernahme aus der Haupt-App; Pfeiltasten auf dem Brett; Umstellung von Pages auf Actions.

## 9. Spike (`S/spike/`, Chromium, StrictMode, alles bestanden)

| Annahme                                                                                                                                                                    | Ergebnis                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Quelle `src/` (im Spike `quelle/`) und Ausgabe im selben Ordner, Build ueber `.bau/`                                                                                       | geht, nur index.html/sw.js/manifest/app ersetzt                                                                                   |
| Modul-Worker mit echter Engine unter Unterpfad                                                                                                                             | `new Worker(…, {type:'module'})` bleibt erhalten (passt zum Harness), Fehlerantwort kommt an                                      |
| Build reproduzierbar an anderem Pfad                                                                                                                                       | ja, Byte fuer Byte; CSS nur in den Schrift-URLs veraendert                                                                        |
| SW: offline, v1->v2                                                                                                                                                        | offline startet samt Worker; alte index.html vom CDN laesst die Installation scheitern, danach holt sie die neue; alter Cache weg |
| `showModal` in useLayoutEffect, Ja mit Routenwechsel                                                                                                                       | Dialog zu, h1 der neuen Seite hat den Fokus; Folgefrage und Escape richtig                                                        |
| `autofocus` als Attribut per ref                                                                                                                                           | wirkt. `close` feuert verspaetet: im Handler `!el.open` pruefen                                                                   |
| `key={nr}` an der Figur                                                                                                                                                    | gleiche Zielzelle startet neu, fremdes Rendern bricht nicht ab                                                                    |
| Embla unter StrictMode                                                                                                                                                     | erzeugen/zerstoeren unauffaellig                                                                                                  |
| `node --test` mit `.ts`, `.d.ts` neben `.js`, `define`-Ersatz                                                                                                              | geht ohne weiteres Paket                                                                                                          |
| Nicht geprueft: echtes Safari/iOS (Pinch, Ton, Modul-Worker aus dem Cache) und das Jekyll-Verhalten von Pages. Groesse: React, Embla, Engine zusammen 82 KB gzip im Spike. |
