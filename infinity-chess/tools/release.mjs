// Macht den aktuellen Stand auslieferbar: setzt die Version, listet die Module zum Vorladen in index.html und
// schreibt Version und Prüfsummen aller Dateien in sw.js. Ohne diesen Schritt bekommen installierte Apps kein Update.
//   npm run release          neue Version schreiben
//   npm run release:check    nur prüfen, ob index.html und sw.js zum Stand der Dateien passen
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = /(id="version">Version )([^<]+)/;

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

function baueSeite(version) {
  const seite = liesText('index.html').replace(VERSION, (_, davor) => davor + version);
  const links = erreichbareModule('src/main.js')
    .map((datei) => `    <link rel="modulepreload" href="${datei}" />\n`)
    .join('');
  return ersetzeAbschnitt(
    seite,
    '<!-- modulepreload:start -->',
    '<!-- modulepreload:end -->',
    links + '    ',
  );
}

function baueServiceWorker(version, seite) {
  const statisch = [
    'manifest.webmanifest',
    ...readdirSync(WURZEL).filter((datei) => datei.endsWith('.png')),
    ...dateienIn('fonts', '.woff2'),
    ...dateienIn('styles', '.css'),
    ...dateienIn('src', '.js'),
  ];
  const eintraege = [['./', seite], ...statisch.map((datei) => [datei, lies(datei)])]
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
const serviceWorker = baueServiceWorker(version, seite);

if (nurPruefen) {
  if (seite !== liesText('index.html') || serviceWorker !== liesText('sw.js')) {
    console.error(
      'index.html oder sw.js passt nicht zu den Dateien. Bitte `npm run release` ausführen.',
    );
    process.exit(1);
  }
  console.log(`Version ${version} ist vollständig.`);
} else {
  writeFileSync(path.join(WURZEL, 'index.html'), seite);
  writeFileSync(path.join(WURZEL, 'sw.js'), serviceWorker);
  console.log(`Version ${version} geschrieben.`);
}
