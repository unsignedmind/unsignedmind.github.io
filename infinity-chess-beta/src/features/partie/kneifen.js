// Zoom mit zwei Fingern: Das Brett folgt den Fingern und rastet beim Loslassen in Nah- oder Übersicht ein.
// Während der Geste ist immer die Übersicht aufgebaut. Passend vergrößert sieht sie genauso aus wie die Nahansicht.
import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.js';
import { darfZoom, setzeZoom, state, zoomAn } from '../../state/zustand.js';
import { zeichne } from '../../ui/ansicht.js';
import { nahFaktor } from '../../ui/brett.js';
import { zeigeMeldung } from '../../ui/seiten.js';

const SCHWELLE = 0.25; // Anteil des Wegs, ab dem die Ansicht wechselt
const DAUER = 160; // Einrasten in ms

let geste = null; // {ids, ziele, abstand, start, nah, faktor}, beim Einrasten ohne ids

const laeuft = () =>
  state.raetsel
    ? state.raetsel.zustand !== 'geloest'
    : !state.rueckblick && !engine.ende(state.partie.g);
const moeglich = () => darfZoom() && laeuft();

// Ist die ganze Seite vergrößert, gehören zwei Finger dem Browser, sonst käme man schlecht wieder heraus
const seiteVergroessert = () => (window.visualViewport?.scale ?? 1) > 1.01;

// Auf dem Spielfeld einer laufenden Partie soll nie die ganze Seite zoomen
const gehoertUns = () => laeuft() && !seiteVergroessert();

// Klassen des Spielfelds. Der Browser liest schon vor der Berührung, ob er selbst zoomen darf.
export const kneifKlasse = () => (gehoertUns() ? 'kneifbar' : '') + (state.kneift ? ' kneift' : '');

const finger = (e) => geste.ids.map((id) => [...e.touches].find((t) => t.identifier === id));
const abstand = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

// Jenseits der beiden Endstufen gibt das Brett nur noch wenig nach
function gedaempft(faktor, nah) {
  const grenze = Math.min(nah, Math.max(1, faktor));
  return grenze * (faktor / grenze) ** 0.2;
}

const anteilNah = (faktor, nah) => Math.min(1, Math.max(0, (faktor - 1) / (nah - 1)));

// Zeichnen ohne die Animation, die sonst zum Zoomknopf gehört
function zeichneRuhig() {
  zeichne();
  $('brett').classList.remove('raus', 'rein');
}

function zeige(faktor) {
  geste.faktor = faktor;
  $('brett').style.transform = `scale(${faktor})`;
  $('brett').style.setProperty('--nah', anteilNah(faktor, geste.nah));
}

function beginne(e) {
  if (geste) return e.preventDefault();
  if (e.touches.length !== 2 || !gehoertUns()) return;
  const beide = [...e.touches];
  if (!beide.every((t) => $('spiel').contains(t.target))) return;
  e.preventDefault(); // weder Seitenzoom noch Tipp auf ein Feld
  if (!moeglich())
    return zeigeMeldung(
      L('Rauszoomen ist hier aus', 'Zooming out is off here'),
      state.raetsel
        ? L('Mit „Hilfen an“ kannst du es einschalten', 'Turn it on with “Markers on”')
        : L(
            'Einschalten kannst du es beim Einrichten der nächsten Partie',
            'You can allow it when you set up the next game',
          ),
    );
  const nah = nahFaktor((state.raetsel ?? state.partie).g.f.n);
  geste = {
    ids: beide.map((t) => t.identifier),
    ziele: new Set(beide.map((t) => t.target)),
    abstand: Math.max(1, abstand(beide)),
    start: zoomAn() ? 1 : nah,
    nah,
  };
  // Der Umbau entfernt die berührten Felder. Ihre Ereignisse kommen dann nur noch bei ihnen selbst an.
  for (const ziel of geste.ziele) {
    ziel.addEventListener('touchmove', bewege, { passive: false });
    ziel.addEventListener('touchend', beende, { passive: false });
    ziel.addEventListener('touchcancel', beende);
  }
  state.kneift = true;
  zeige(geste.start);
  zeichneRuhig();
}

function bewege(e) {
  if (!geste?.ids) return;
  if (e.cancelable) e.preventDefault();
  if (!moeglich()) return raeumeAuf(); // Partie währenddessen beendet
  const beide = finger(e);
  if (beide.every(Boolean))
    zeige(gedaempft((geste.start * abstand(beide)) / geste.abstand, geste.nah));
}

function beende(e) {
  if (e.cancelable) e.preventDefault();
  if (!geste?.ids || finger(e).every(Boolean)) return;
  if (!moeglich()) return raeumeAuf();
  const { start, nah, faktor } = geste;
  const warWeit = start === 1;
  const anteil = anteilNah(faktor, nah);
  const wechselt = e.type === 'touchend' && (warWeit ? anteil : 1 - anteil) > SCHWELLE;
  const weit = warWeit !== wechselt;
  loeseFinger();
  zeige(weit ? 1 : nah);
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fertig = () => {
    if (moeglich() && wechselt) setzeZoom(weit);
    raeumeAuf();
  };
  $('brett').animate(
    [
      { transform: `scale(${faktor})`, '--nah': anteil },
      { transform: `scale(${geste.faktor})`, '--nah': weit ? 0 : 1 },
    ],
    { duration: ruhig ? 0 : DAUER, easing: 'ease-out' },
  );
  setTimeout(fertig, ruhig ? 0 : DAUER);
}

function loeseFinger() {
  for (const ziel of geste.ziele) {
    ziel.removeEventListener('touchmove', bewege);
    ziel.removeEventListener('touchend', beende);
    ziel.removeEventListener('touchcancel', beende);
  }
  geste.ids = null;
}

function raeumeAuf() {
  loeseFinger();
  geste = null;
  state.kneift = false;
  $('brett').style.transform = '';
  $('brett').style.removeProperty('--nah');
  zeichneRuhig();
}

export function initKneifen() {
  $('spiel').addEventListener('touchstart', beginne, { passive: false });
  // Safari meldet den Seitenzoom zusätzlich über eigene Ereignisse
  for (const art of ['gesturestart', 'gesturechange'])
    document.addEventListener(
      art,
      (e) => {
        if (geste || ($('spiel').contains(e.target) && gehoertUns())) e.preventDefault();
      },
      { passive: false },
    );
  window.visualViewport?.addEventListener('resize', () => {
    $('spiel').classList.toggle('kneifbar', gehoertUns());
  });
}
