// Updates: Der Service Worker lädt eine neue Version im Hintergrund, aktiv wird sie erst mit „Aktualisieren“
import { baueLager } from '../../state/lager.ts';

export type Suchmeldung = 'sucht' | 'gesperrt' | 'offline' | 'gefunden' | 'laedt' | 'aktuell';
export interface Updatestand {
  readonly moeglich: boolean; // läuft hier überhaupt ein Service Worker?
  readonly meldung: Suchmeldung | null; // steht kurz auf dem Suchknopf
  readonly hinweis: boolean;
  readonly geklickt: boolean; // „Aktualisieren“ wurde gedrückt
}
export const updateLager = baueLager<Updatestand>(() => ({
  moeglich: true,
  meldung: null,
  hinweis: false,
  geklickt: false,
}));

const MELDEDAUER = 4000;
const NOTFALL = 4000; // so lange darf der Wechsel dauern
const ABSTAND = 60_000; // höchstens eine stille Suche je Minute
const TAKT = 900_000;

let reg: ServiceWorkerRegistration | null = null;
let weg: ServiceWorker | null = null; // mit „Später“ weggetippte Version
let zuletzt = 0;
let meldeTakt: ReturnType<typeof setTimeout> | undefined;

// Beim Entwickeln würde der Zwischenspeicher jede Änderung verdecken. Mit ?sw läuft er auch lokal.
const lokal = () =>
  import.meta.env?.DEV || // in den Tests gibt es env nicht
  (['localhost', '127.0.0.1'].includes(location.hostname) &&
    !new URLSearchParams(location.search).has('sw'));

function melde(meldung: Suchmeldung): void {
  updateLager.setze({ meldung });
  clearTimeout(meldeTakt);
  meldeTakt = setTimeout(() => updateLager.setze({ meldung: null }), MELDEDAUER);
}

// Ohne Controller ist es die erste Installation und kein Update
function pruefeHinweis(): void {
  if (reg?.waiting && navigator.serviceWorker.controller && weg !== reg.waiting)
    updateLager.setze({ hinweis: true });
}

const folge = (worker: ServiceWorker | null): void =>
  worker?.addEventListener('statechange', () => {
    if (worker.state === 'installed') pruefeHinweis();
  });

async function pruefeAufUpdate(r: ServiceWorkerRegistration): Promise<void> {
  zuletzt = Date.now();
  await r.update();
}

function pruefeStill(): void {
  if (reg && !document.hidden && Date.now() - zuletzt > ABSTAND)
    pruefeAufUpdate(reg).catch(() => {});
}

export async function sucheUpdate(): Promise<void> {
  if (!reg) return melde('gesperrt');
  weg = null;
  clearTimeout(meldeTakt); // sonst verschwände „Suche …“ mit der Meldung davor
  updateLager.setze({ meldung: 'sucht' });
  try {
    await pruefeAufUpdate(reg);
  } catch {
    return melde('offline');
  }
  if (reg.waiting) {
    pruefeHinweis();
    return melde('gefunden');
  }
  melde(reg.installing ? 'laedt' : 'aktuell');
}

export function verschiebeUpdate(): void {
  weg = reg?.waiting ?? null;
  updateLager.setze({ hinweis: false });
}

export function aktualisiere(): void {
  updateLager.setze({ geklickt: true });
  if (reg?.waiting) reg.waiting.postMessage('aktivieren');
  else location.reload();
  setTimeout(() => location.reload(), NOTFALL);
}

export async function starteUpdate(): Promise<void> {
  if (!('serviceWorker' in navigator) || lokal()) return updateLager.setze({ moeglich: false });
  const sw = navigator.serviceWorker;
  sw.addEventListener('controllerchange', () => {
    // Ohne Klick hier hat der erste Service Worker übernommen oder ein anderer Tab aktualisiert
    if (updateLager.lies().geklickt) location.reload();
    else updateLager.setze({ hinweis: false });
  });
  try {
    reg = await sw.register('sw.js', { updateViaCache: 'none' });
  } catch {
    return; // ohne Service Worker läuft die App normal weiter, nur nicht offline
  }
  const r = reg;
  pruefeHinweis();
  folge(r.installing);
  r.addEventListener('updatefound', () => folge(r.installing));
  // Das iPhone weckt die App oft nur auf, statt sie neu zu laden: beim Zurückkommen nachsehen
  document.addEventListener('visibilitychange', pruefeStill);
  addEventListener('pageshow', pruefeStill);
  setInterval(pruefeStill, TAKT);
  pruefeStill();
}
