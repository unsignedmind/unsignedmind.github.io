// Bildschirme und Wege dazwischen. Der Hash der Adresse trägt den Namen der Route, damit „Zurück“ funktioniert.
import { $ } from './lib/dom.js';
import { leereAuswahl, state } from './state/zustand.js';
import { zeichne } from './ui/ansicht.js';

// Je Route die übergeordnete
const ELTERN = {
  menue: null,
  modus: 'menue',
  einrichten: 'modus',
  armee: 'einrichten',
  partie: 'menue',
  rueckblick: 'partie',
  raetsel: 'menue',
  aufgabe: 'raetsel',
  statistik: 'menue',
  partien: 'statistik',
  regeln: 'menue',
  'regeln-basis': 'regeln',
  'regeln-figuren': 'regeln',
  'regeln-modi': 'regeln',
  'regeln-hilfen': 'regeln',
};

// Diese Routen teilen sich den Bildschirm mit dem Spielfeld
const FELD = ['partie', 'rueckblick', 'aufgabe'];

// Verhalten je Route, eingetragen von den Funktionsbereichen:
//   pruefe()          vor dem Wechsel; ein Routenname leitet um, false bricht ab
//   betrete(vorher)   füllt den Bildschirm, bevor er sichtbar wird
//   danach()          sobald er sichtbar ist
//   verlasse()        bei jedem Wechsel zu einer anderen Route, auch wenn diese hier nicht offen war
const HAKEN = {};

let herkunft = null; // von wo die Anleitung geöffnet wurde

export const registriereRoute = (name, haken) => {
  HAKEN[name] = haken;
};

const tiefe = (route) => {
  let n = 0;
  while ((route = ELTERN[route])) n++;
  return n;
};

const abschnitt = (route) => $('s-' + (FELD.includes(route) ? 'feld' : route));

export function geheZu(ziel, sofort) {
  const route = ziel in ELTERN ? ziel : 'menue';
  const umleitung = HAKEN[route]?.pruefe?.();
  if (umleitung === false) return;
  if (umleitung) return geheZu(umleitung, sofort);

  const vorher = state.bildschirm;
  const neu = route !== vorher;
  state.bildschirm = route;
  for (const [name, haken] of Object.entries(HAKEN)) if (name !== route) haken.verlasse?.();
  if (neu) leereAuswahl();
  HAKEN[route]?.betrete?.(vorher);

  const el = abschnitt(route);
  for (const bild of document.querySelectorAll('.bild')) bild.hidden = bild !== el;
  el.classList.remove('vor', 'rueck');
  if (!sofort && neu) {
    void el.offsetWidth; // startet die Animation neu
    const zurueck =
      tiefe(route) < tiefe(vorher) || (route === 'partien' && vorher === 'rueckblick');
    el.classList.add(zurueck ? 'rueck' : 'vor');
  }
  if (FELD.includes(route)) zeichne();
  HAKEN[route]?.danach?.();
  if (neu) {
    scrollTo(0, 0);
    if (!sofort) el.querySelector('h1').focus({ preventScroll: true });
  }
  if (location.hash.slice(1) !== route) location.hash = route;
}

// Öffnet die Anleitung aus einer Partie heraus, „Zurück“ führt wieder dorthin
export function oeffneAnleitung() {
  geheZu('regeln');
  herkunft = 'partie';
}

function geheZurueck() {
  const { bildschirm, rueckblick } = state;
  if (bildschirm === 'regeln' && herkunft) {
    const ziel = herkunft;
    herkunft = null;
    return geheZu(ziel);
  }
  geheZu(
    bildschirm === 'rueckblick' && rueckblick?.archiv ? 'partien' : ELTERN[bildschirm] || 'menue',
  );
}

export function initRouter() {
  // Animationen auf dem Bildschirm würden das Overlay und klebende Leisten stören: Klasse danach entfernen
  for (const el of document.querySelectorAll('.bild'))
    el.addEventListener('animationend', (e) => {
      if (e.target === el) el.classList.remove('vor', 'rueck');
    });
  addEventListener('hashchange', () => {
    const route = location.hash.slice(1) || 'menue';
    if (route !== state.bildschirm) geheZu(route);
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-zu]')) return geheZurueck();
    const b = e.target.closest('[data-geh]');
    if (b) {
      herkunft = null;
      geheZu(b.dataset.geh);
    }
  });
}
