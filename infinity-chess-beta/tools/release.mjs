// Macht den aktuellen Stand auslieferbar: setzt die Version, listet die Module zum Vorladen in index.html und
// schreibt Version und Prüfsummen aller Dateien in sw.js. Ohne diesen Schritt bekommen installierte Apps kein Update.
//   npm run release          neue Version schreiben
//   npm run release:check    nur prüfen, ob index.html und sw.js zum Stand der Dateien passen
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = /(id="version">(?:Beta|Version) )([^<]+)/;

// Der Ordnername entscheidet, ob dies die Beta ist. Sie heißt anders und lässt sich neben der App installieren.
const ORDNER = path.basename(WURZEL);
const BETA = ORDNER.endsWith('-beta');
const NAME = BETA ? 'Infinity Chess Beta' : 'Infinity Chess';

const lies = (datei) => readFileSync(path.join(WURZEL, datei));
const liesText = (datei) => lies(datei).toString('utf8');
const dateienIn = (ordner, endung) =>
  readdirSync(path.join(WURZEL, ordner), { recursive: true })
    .map((datei) => path.posix.join(ordner, datei.split(path.sep).join('/')))
    .filter((datei) => datei.endsWith(endung))
    .sort();

function ersetzeAbschnitt(text, start, ende, inhalt) {
  const i = text.indexOf(start);
  const j = text.indexOf(ende);
  if (i < 0 || j < i) throw new Error(`Markierung fehlt: ${start}`);
  return text.slice(0, i + start.length) + '\n' + inhalt + text.slice(j);
}

const pruefsumme = (inhalt) => 'sha256-' + createHash('sha256').update(inhalt).digest('base64');

// Alle Module, die der Einstieg über Importe erreicht
function erreichbareModule(einstieg) {
  const gefunden = new Set();
  const besuche = (datei) => {
    if (gefunden.has(datei)) return;
    gefunden.add(datei);
    for (const [, ziel] of liesText(datei).matchAll(/^(?:import|export)\b[^;]*?from '(\.[^']+)'/gm))
      besuche(path.posix.join(path.posix.dirname(datei), ziel));
  };
  besuche(einstieg);
  return [...gefunden].sort();
}

// Adresse mit Prüfsumme. Safari behält Module und Stylesheets über das Neuladen hinweg im Arbeitsspeicher und fragt
// den Service Worker gar nicht erst. Bei gleicher Adresse liefe nach einem Update alter Code in der neuen Seite.
const mitSumme = (datei) =>
  `${datei}?v=${createHash('sha256').update(lies(datei)).digest('hex').slice(0, 10)}`;

function baueSeite(version) {
  const seite = liesText('index.html')
    .replace(VERSION, `id="version">${BETA ? 'Beta' : 'Version'} ${version}`)
    .replace(/<title>[^<]*/, `<title>${NAME}`)
    .replace(/(name="apple-mobile-web-app-title" content=")[^"]*/, `$1${NAME}`)
    .replace(/(?<=<link rel="stylesheet" href=")([^"?]+)[^"]*/g, (_, datei) => mitSumme(datei))
    .replace(/(?<=<script type="module" src=")([^"?]+)[^"]*/, (_, datei) => mitSumme(datei));
  const module = erreichbareModule('src/main.js');
  // Die Import-Map gibt auch den Importen in den Modulen diese Adressen, sie muss vor dem ersten Modul stehen
  const karte = JSON.stringify(
    { imports: Object.fromEntries(module.map((d) => [`./${d}`, `./${mitSumme(d)}`])) },
    null,
    2,
  ).replace(/^/gm, '      ');
  const links =
    `    <script type="importmap">\n${karte}\n    </script>\n` +
    module.map((datei) => `    <link rel="modulepreload" href="${mitSumme(datei)}" />\n`).join('');
  return ersetzeAbschnitt(
    seite,
    '<!-- modulepreload:start -->',
    '<!-- modulepreload:end -->',
    links + '    ',
  );
}

const baueManifest = () =>
  liesText('manifest.webmanifest')
    .replace(/("(?:short_)?name": ")[^"]*/g, `$1${NAME}`)
    .replace(/("id": ")[^"]*/, `$1/${ORDNER}/`)
    // Der Verweis auf sich selbst: Nur damit verrät Android der Seite, ob die App installiert ist
    .replace(/("url": "https:\/\/[^/"]+\/)[^/"]+/, `$1${ORDNER}`);

function baueServiceWorker(version, seite, manifest) {
  const statisch = [
    ...readdirSync(WURZEL).filter((datei) => datei.endsWith('.png')),
    ...dateienIn('fonts', '.woff2'),
    ...dateienIn('styles', '.css'),
    ...dateienIn('src', '.js'),
  ];
  const eintraege = [
    ['./', seite],
    ['manifest.webmanifest', manifest],
    ...statisch.map((datei) => [datei, lies(datei)]),
  ]
    .map(([pfad, inhalt]) => `  '${pfad}': '${pruefsumme(inhalt)}',\n`)
    .join('');
  return ersetzeAbschnitt(
    liesText('sw.js'),
    '// release:start',
    '// release:end',
    `const VERSION = '${version}';\nconst DATEIEN = {\n${eintraege}};\n`,
  );
}

const jetzt = () =>
  new Date().toLocaleString('de-DE', {
    timeZone: 'Europe/Berlin',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

const nurPruefen = process.argv.includes('--check');
const version = nurPruefen ? liesText('index.html').match(VERSION)[2] : jetzt();
const seite = baueSeite(version);
const dateien = { 'index.html': seite, 'manifest.webmanifest': baueManifest() };
dateien['sw.js'] = baueServiceWorker(version, seite, dateien['manifest.webmanifest']);

if (nurPruefen) {
  const veraltet = Object.keys(dateien).filter((datei) => dateien[datei] !== liesText(datei));
  if (veraltet.length) {
    console.error(`Veraltet: ${veraltet.join(', ')}. Bitte \`npm run release\` ausführen.`);
    process.exit(1);
  }
  console.log(`Version ${version} ist vollständig.`);
} else {
  for (const [datei, inhalt] of Object.entries(dateien))
    writeFileSync(path.join(WURZEL, datei), inhalt);
  console.log(`Version ${version} geschrieben.`);
}
