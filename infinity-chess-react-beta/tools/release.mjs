// Baut die App und legt das Ergebnis neben die Quellen: index.html, sw.js, manifest.webmanifest und app/.
// GitHub Pages liefert genau diese Dateien aus. Ohne diesen Schritt bekommen installierte Apps kein Update.
//   npm run release          mit neuer Version bauen und ersetzen
//   npm run release:check    nur prüfen, ob die eingecheckte Ausgabe zu den Quellen passt
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ORDNER, WURZEL, fassungVon } from '../fassung.config.js';

const BAU = path.join(WURZEL, '.bau');
// Nur das wird ersetzt, sonst rührt das Release nichts an
const AUSGABE = ['index.html', 'sw.js', 'manifest.webmanifest', 'app'];
const VERSION = /(?<=<meta name="version" content=")[^"]*/;

const pruefsumme = (inhalt) => 'sha256-' + createHash('sha256').update(inhalt).digest('base64');

export const baueManifest = (ordner) => {
  const { name } = fassungVon(ordner);
  const bild = (px, mehr) => ({
    src: `app/icon-${px}.png`,
    sizes: `${px}x${px}`,
    type: 'image/png',
    ...mehr,
  });
  return (
    JSON.stringify(
      {
        name,
        short_name: name,
        description: 'Schach auf einem Brett ohne Rand',
        lang: 'de',
        id: `/${ordner}/`,
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#4a0d2e',
        theme_color: '#4a0d2e',
        icons: [bild(192), bild(512), bild(512, { purpose: 'maskable' })],
        // Der Verweis auf sich selbst: Nur damit verrät Android der Seite, ob die App installiert ist
        related_applications: [
          {
            platform: 'webapp',
            url: `https://unsignedmind.github.io/${ordner}/manifest.webmanifest`,
          },
        ],
      },
      null,
      2,
    ) + '\n'
  );
};

// dateien: {Pfad: Inhalt} alles, was offline gebraucht wird, './' ist die Seite
export function baueServiceWorker(vorlage, { ordner, version, dateien }) {
  const { cache, alteCaches } = fassungVon(ordner);
  const liste = Object.entries(dateien)
    .map(([pfad, inhalt]) => `  '${pfad}': '${pruefsumme(inhalt)}',\n`)
    .join('');
  // Zwei Releases in derselben Minute hätten sonst denselben Cache, und das zweite überschriebe die laufende Version
  const kennung = createHash('sha256').update(liste).digest('hex').slice(0, 8);
  const kopf = [
    `const VERSION = ${JSON.stringify(version)};`,
    `const VORSATZ = ${JSON.stringify(cache)};`,
    `const ALTE_VORSAETZE = ${JSON.stringify(alteCaches)};`,
    `const SPEICHER = ${JSON.stringify(`${cache}${version}-${kennung}`)};`,
    `const DATEIEN = {\n${liste}};`,
  ].join('\n');
  if (!vorlage.includes('// release:liste')) throw new Error('Markierung fehlt in src/sw.js');
  return vorlage
    .replace(/^\/\* global .*\n/, '// Erzeugt von tools/release.mjs aus src/sw.js\n')
    .replace('// release:liste', () => kopf);
}

const alleDateien = (wurzel, start = '') =>
  readdirSync(path.join(wurzel, start), { withFileTypes: true })
    .flatMap((d) => {
      const pfad = path.posix.join(start, d.name);
      return d.isDirectory() ? alleDateien(wurzel, pfad) : [pfad];
    })
    .sort();

async function baue(version) {
  process.env.VERSION = version;
  process.env.NODE_ENV = 'production';
  const { build } = await import('vite');
  await build({
    configFile: path.join(WURZEL, 'vite.config.js'),
    root: path.join(WURZEL, 'src'),
    logLevel: 'warn',
  });
  writeFileSync(path.join(BAU, 'manifest.webmanifest'), baueManifest(ORDNER));
  const gebaut = alleDateien(BAU);
  const fremd = gebaut.filter((d) => !AUSGABE.includes(d.split('/')[0]));
  if (fremd.length) throw new Error(`Unerwartet im Build: ${fremd.join(', ')}`);
  if (gebaut.some((d) => path.posix.basename(d).startsWith('_')))
    throw new Error('Dateien mit führendem Unterstrich liefert GitHub Pages nicht aus.');
  const lies = (d) => readFileSync(path.join(BAU, d));
  const dateien = { './': lies('index.html') };
  for (const d of gebaut) if (d !== 'index.html') dateien[d] = lies(d);
  const vorlage = readFileSync(path.join(WURZEL, 'src/sw.js'), 'utf8');
  writeFileSync(
    path.join(BAU, 'sw.js'),
    baueServiceWorker(vorlage, { ordner: ORDNER, version, dateien }),
  );
}

const jetzt = () =>
  new Date().toLocaleString('de-DE', {
    timeZone: 'Europe/Berlin',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

const ausgabeDateien = (wurzel) =>
  AUSGABE.filter((d) => existsSync(path.join(wurzel, d))).flatMap((d) =>
    d === 'app' ? alleDateien(wurzel, d) : [d],
  );

async function pruefe() {
  const seite = path.join(WURZEL, 'index.html');
  const version = existsSync(seite) && readFileSync(seite, 'utf8').match(VERSION)?.[0];
  if (!version) throw new Error('Es gibt noch keine Ausgabe. Bitte `npm run release` ausführen.');
  await baue(version);
  const inhalt = (wurzel, d) => {
    const datei = path.join(wurzel, d);
    return existsSync(datei) ? readFileSync(datei) : null;
  };
  const falsch = [...new Set([...ausgabeDateien(BAU), ...ausgabeDateien(WURZEL)])].filter((d) => {
    const neu = inhalt(BAU, d);
    const da = inhalt(WURZEL, d);
    return !neu || !da || !neu.equals(da);
  });
  if (falsch.length)
    throw new Error(`Veraltet: ${falsch.join(', ')}. Bitte \`npm run release\` ausführen.`);
  console.log(`Version ${version} ist vollständig.`);
}

async function veroeffentliche() {
  const version = jetzt();
  await baue(version); // erst nach einem vollständigen Build wird etwas ersetzt
  rmSync(path.join(WURZEL, 'app'), { recursive: true, force: true });
  for (const d of AUSGABE) cpSync(path.join(BAU, d), path.join(WURZEL, d), { recursive: true });
  console.log(`Version ${version} geschrieben.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  try {
    await (process.argv.includes('--check') ? pruefe() : veroeffentliche());
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
