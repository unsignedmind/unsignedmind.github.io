// Erzeugt von tools/release.mjs aus src/sw.js
// Vorlage des Service Workers: offline spielen und Updates auf Knopfdruck.

const VERSION = "01.01.2027, 23:32";
const VORSATZ = "react-beta-ic-";
const ALTE_VORSAETZE = [];
const SPEICHER = "react-beta-ic-01.01.2027, 23:32-ef973b59";
const DATEIEN = {
  './': 'sha256-9pmRtBVV/JAN9KNccYW+bsn8GcyCS2erC5G8SU+tURY=',
  'app/apple-touch-icon.png': 'sha256-IzimiA93Df7ikwvbPosrEcMvIPOdPuG/z4TrnPQT1MM=',
  'app/datei-index-B_FmjqRd.css': 'sha256-Czx6lywM82/10tKgfkATuUAloWCTJyF9QvL6f7GRrqI=',
  'app/datei-lilita-one-DJTEF1DC.woff2': 'sha256-JQ/75na8jPWqdfd/f9KIVP1YxJWaG+bwZQK2ToqswCA=',
  'app/datei-nunito-500-DZrrN2qX.woff2': 'sha256-il/X848qsohbOj/+d3GXrxHRUljPBDBQDAO5WspEpZk=',
  'app/datei-nunito-700-C7eHuTQH.woff2': 'sha256-rw3xy6l5LVMF0BGwVZ8MIrD6HvOwOUG3CzKpRrmwRx8=',
  'app/datei-nunito-800-LYciruku.woff2': 'sha256-M5PUuhi5iMZDlUnLQRacZODk9UXd8ZJbV2QPlShLQMI=',
  'app/icon-192.png': 'sha256-LSMleHdgPVI+nGzjzfG9T3PaWpRvV8jvmcRypDDjV9w=',
  'app/icon-512.png': 'sha256-SniX7vg8jHqrQcoBE2fNQnZx+WFNtqB46/o+uTMXFAs=',
  'app/start-DaTb4JP2.js': 'sha256-sLCDeNLpYxSyX9Sn1+64C/cCJQwSX9QoapaF0gMFTjc=',
  'app/worker-C8nB1AYC.js': 'sha256-zRza9r8InEsgdUcFChxNV7l9Kb80JfD+8kNxgFwc4/A=',
  'manifest.webmanifest': 'sha256-drdCljDE2/7ouVCmZf0lF9G5Wh+dTJWewBsX+oyozvc=',
};

// Alle Apps dieser Domain teilen sich die Caches. Jede räumt nur ihre eigenen auf, siehe fassung.config.js.
const alteFassung = (name) => ALTE_VORSAETZE.some((v) => name.startsWith(v));
const eigener = (name) => name.startsWith(VORSATZ) || alteFassung(name);

// Lädt eine Datei am Zwischenspeicher vorbei. Liefert der Server noch den alten Stand, passt die Prüfsumme nicht und
// die Installation scheitert als Ganzes. So mischen sich nie zwei Versionen; der Browser versucht es später wieder.
async function lade(speicher, pfad, integrity) {
  const antwort = await fetch(`${pfad}?v=${encodeURIComponent(VERSION)}`, {
    cache: 'reload',
    integrity,
  });
  if (!antwort.ok) throw new Error(`Nicht geladen: ${pfad}`);
  await speicher.put(pfad, antwort);
}

async function installiere() {
  const speicher = await caches.open(SPEICHER);
  await Promise.all(Object.entries(DATEIEN).map(([pfad, summe]) => lade(speicher, pfad, summe)));
  // Umstieg von einer früheren Fassung ohne Knopf
  if ((await caches.keys()).some(alteFassung)) self.skipWaiting();
}

async function raeumeAuf() {
  const alte = (await caches.keys()).filter((name) => eigener(name) && name !== SPEICHER);
  // Für die Liste der Neuigkeiten: Hier wurde eine ältere Version ersetzt
  if (alte.length) await (await caches.open(SPEICHER)).put('aktualisiert', new Response('ja'));
  await Promise.all(alte.map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function antworte(anfrage) {
  const speicher = await caches.open(SPEICHER);
  const ziel = anfrage.mode === 'navigate' ? './' : anfrage;
  return (await speicher.match(ziel, { ignoreSearch: true })) || fetch(anfrage);
}

self.addEventListener('install', (e) => e.waitUntil(installiere()));
self.addEventListener('activate', (e) => e.waitUntil(raeumeAuf()));
self.addEventListener('message', (e) => {
  if (e.data === 'aktivieren') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(antworte(e.request));
});
