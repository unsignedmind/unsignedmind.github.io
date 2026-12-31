import { $ } from '../../lib/dom.js';
import { L } from '../../i18n/sprache.js';

// Updates: Der Service Worker lädt eine neue Version im Hintergrund, aktiv wird sie erst mit „Aktualisieren“
const sw = navigator.serviceWorker;
let reg = null;
let geklickt = false;
let weg = null; // mit „Später“ weggetippte Version
let zuletzt = 0;
let meldeTakt;

// Beim Entwickeln würde der Zwischenspeicher jede Änderung verdecken. Mit ?sw läuft er auch lokal.
const lokal = () =>
  ['localhost', '127.0.0.1'].includes(location.hostname) &&
  !new URLSearchParams(location.search).has('sw');

const suchText = () => L('Nach Updates suchen', 'Check for updates');

function melde(text) {
  $('updsuch').textContent = text;
  clearTimeout(meldeTakt);
  meldeTakt = setTimeout(() => {
    $('updsuch').textContent = suchText();
  }, 4000);
}

export function zeigeUpdateTexte() {
  $('updsuch').textContent = suchText();
  $('neuv').querySelector('span').textContent = L(
    'Neue Version verfügbar',
    'New version available',
  );
  $('spaeter').textContent = L('Später', 'Later');
  $('aktual').textContent = L('Aktualisieren', 'Update');
}

function zeigeHinweis() {
  if (reg.waiting && sw.controller && weg !== reg.waiting) $('neuv').hidden = false;
}

const folge = (worker) =>
  worker?.addEventListener('statechange', () => {
    if (worker.state === 'installed') zeigeHinweis();
  });

async function pruefeAufUpdate() {
  zuletzt = Date.now();
  await reg.update();
}

function pruefeStill() {
  if (!document.hidden && Date.now() - zuletzt > 60000) pruefeAufUpdate().catch(() => {});
}

async function sucheUpdate() {
  if (!reg) return melde(L('Gerade nicht möglich', 'Not possible right now'));
  weg = null;
  $('updsuch').textContent = L('Suche …', 'Checking …');
  try {
    await pruefeAufUpdate();
  } catch {
    return melde(L('Keine Verbindung', 'No connection'));
  }
  if (reg.waiting) {
    zeigeHinweis();
    return melde(L('Neue Version gefunden', 'New version found'));
  }
  melde(
    reg.installing
      ? L('Neue Version wird geladen', 'Downloading new version')
      : L('Du hast die neueste Version', 'You have the latest version'),
  );
}

function aktualisiere() {
  $('aktual').textContent = L('Moment …', 'One moment …');
  geklickt = true;
  if (reg.waiting) reg.waiting.postMessage('aktivieren');
  else location.reload();
  setTimeout(() => location.reload(), 4000);
}

export async function initUpdate() {
  if (!sw || lokal()) {
    $('updsuch').hidden = true;
    return;
  }
  $('updsuch').onclick = sucheUpdate;
  $('aktual').onclick = aktualisiere;
  $('spaeter').onclick = () => {
    weg = reg.waiting;
    $('neuv').hidden = true;
  };
  sw.addEventListener('controllerchange', () => {
    if (geklickt) location.reload();
    else $('neuv').hidden = true;
  });
  try {
    reg = await sw.register('sw.js', { updateViaCache: 'none' });
  } catch {
    // ohne Service Worker läuft die App normal weiter, nur nicht offline
  }
  if (!reg) return;
  zeigeHinweis();
  folge(reg.installing);
  reg.addEventListener('updatefound', () => folge(reg.installing));
  // Das iPhone weckt die App oft nur auf, statt sie neu zu laden: beim Zurückkommen nachsehen
  document.addEventListener('visibilitychange', pruefeStill);
  addEventListener('pageshow', pruefeStill);
  setInterval(pruefeStill, 900000);
  pruefeStill();
}
