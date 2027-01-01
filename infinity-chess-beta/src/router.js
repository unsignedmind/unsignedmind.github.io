// Bildschirme und Wege dazwischen. Der Hash der Adresse trägt den Namen der Route, damit „Zurück“ funktioniert.
import { $ } from './lib/dom.js';
import { leereAuswahl, state } from './state/zustand.js';
import { zeichne } from './ui/ansicht.js';
import { initTabs, istTab, zeigeNav, zeigeTab } from './ui/tabs.js';

// Je Route die übergeordnete
const ELTERN = {
  menue: null,
  einrichten: 'menue',
  shop: null,
  ware: 'shop',
  kronen: 'shop',
  armee: 'einrichten',
  partie: 'menue',
  rueckblick: 'partie',
  raetsel: null,
  aufgabe: 'raetsel',
  profil: null,
  einstellungen: null,
  partien: 'profil',
  elokurve: 'profil',
  erfolge: 'profil',
  regeln: 'menue',
  training: 'regeln',
  uebung: 'training',
  strategie: 'regeln',
  lektion: 'strategie',
  'regeln-basis': 'regeln',
  'regeln-figuren': 'regeln',
  'regeln-modi': 'regeln',
  'regeln-hilfen': 'regeln',
};

// Diese Routen teilen sich den Bildschirm mit dem Spielfeld
const FELD = ['partie', 'rueckblick', 'aufgabe'];

// Von der Einrichtung an verschwindet die untere Leiste
const OHNE_LEISTE = [...FELD, 'einrichten', 'armee', 'uebung', 'lektion'];

// Verhalten je Route, eingetragen von den Funktionsbereichen:
//   pruefe()          vor dem Wechsel; ein Routenname leitet um, false bricht ab
//   betrete(vorher)   füllt den Bildschirm, bevor er sichtbar wird
//   danach()          sobald er sichtbar ist
//   zurueck()         Route für „Zurück“, wenn es nicht die übergeordnete ist
//   verlasse()        bei jedem Wechsel zu einer anderen Route, auch wenn diese hier nicht offen war
const HAKEN = {};

let archivVon = 'partien'; // von wo eine vergangene Partie geöffnet wurde
let herkunft = null; // von wo die Anleitung geöffnet wurde

export const registriereRoute = (name, haken) => {
  HAKEN[name] = haken;
};

const tiefe = (route) => {
  let n = 0;
  while ((route = ELTERN[route])) n++;
  return n;
};

const abschnitt = (route) =>
  $(istTab(route) ? 'tabs' : 's-' + (FELD.includes(route) ? 'feld' : route));

// Bereich der unteren Leiste, zu dem eine Route gehört
const wurzel = (route) => {
  while (ELTERN[route]) route = ELTERN[route];
  return route;
};

// Füllt die Bereiche der unteren Leiste, beim Wischen sind auch die Nachbarn zu sehen
export function fuelleTabs(ausser, vorher = '') {
  for (const [name, haken] of Object.entries(HAKEN))
    if (istTab(name) && name !== ausser) haken.betrete?.(vorher);
}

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
  if (route === 'rueckblick' && ['profil', 'partien'].includes(vorher)) archivVon = vorher;
  HAKEN[route]?.betrete?.(vorher);
  if (istTab(route) && !istTab(vorher)) fuelleTabs(route, vorher);

  const el = abschnitt(route);
  for (const bild of document.querySelectorAll('.bild, #tabs')) bild.hidden = bild !== el;
  zeigeNav(OHNE_LEISTE.includes(route) ? null : wurzel(route));
  el.classList.remove('vor', 'rueck');
  if (istTab(route)) zeigeTab(route, !sofort && istTab(vorher));
  if (!sofort && neu && !(istTab(route) && istTab(vorher))) {
    void el.offsetWidth; // startet die Animation neu
    const zurueck =
      tiefe(route) < tiefe(vorher) || (route === 'partien' && vorher === 'rueckblick');
    el.classList.add(zurueck ? 'rueck' : 'vor');
  }
  if (FELD.includes(route)) zeichne();
  HAKEN[route]?.danach?.();
  if (neu) {
    scrollTo(0, 0);
    if (!sofort)
      (istTab(route) ? $('s-' + route) : el).querySelector('h1').focus({ preventScroll: true });
  }
  if (location.hash.slice(1) === route) return;
  if (istTab(route) && istTab(vorher)) history.replaceState(null, '', '#' + route);
  else location.hash = route;
}

// Öffnet die Anleitung aus einer Partie heraus, „Zurück“ führt wieder dorthin
export function oeffneAnleitung() {
  geheZu('regeln');
  herkunft = 'partie';
  zeigeNav(null); // die Partie läuft noch
}

function geheZurueck() {
  const { bildschirm, rueckblick } = state;
  if (bildschirm === 'regeln' && herkunft) {
    const ziel = herkunft;
    herkunft = null;
    return geheZu(ziel);
  }
  geheZu(
    bildschirm === 'rueckblick' && rueckblick?.archiv
      ? archivVon
      : HAKEN[bildschirm]?.zurueck?.() || ELTERN[bildschirm] || 'menue',
  );
}

export function initRouter() {
  // Animationen auf dem Bildschirm würden das Overlay und klebende Leisten stören: Klasse danach entfernen
  for (const el of document.querySelectorAll('.bild, #tabs'))
    el.addEventListener('animationend', (e) => {
      if (e.target === el) el.classList.remove('vor', 'rueck');
    });
  addEventListener('hashchange', () => {
    const route = location.hash.slice(1) || 'menue';
    if (route !== state.bildschirm) geheZu(route);
  });
  initTabs(geheZu);
  $('nav').addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]')?.dataset.tab;
    if (!tab) return;
    if (tab === state.bildschirm) $('s-' + tab).scrollTo({ top: 0, behavior: 'smooth' });
    else geheZu(tab);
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
