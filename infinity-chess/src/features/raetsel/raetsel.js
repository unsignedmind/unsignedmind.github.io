import { heute } from '../../lib/zeit.js';
import * as engine from '../../engine/index.js';
import { RAETSEL } from '../../data/tagesraetsel.js';
import { RTYP } from '../../i18n/sprache.js';
import { lies, SCHLUESSEL, schreibe } from '../../state/speicher.js';
import { state } from '../../state/zustand.js';

// Drei Tagesrätsel pro Tag, für alle Spieler dieselben, und die gelösten auf diesem Gerät
export const geloesteRaetsel = lies(SCHLUESSEL.raetsel, {}); // je Rätsel {am Tag, hilfe, versuch}

export const raetselSchluessel = (tag, typ) => (typ === 'kurz' ? tag : tag + '-' + typ);

// Zahl der gelösten Aufgaben eines Tages
export const geloest = (tag) =>
  Object.keys(RTYP).filter((t) => geloesteRaetsel[raetselSchluessel(tag, t)]).length;

// kurz: Montag bis Mittwoch in 2 Zügen, sonst 3. lang: Montag bis Donnerstag in 4, sonst 5. partie: ganze Partie
export function raetselVom(tag, typ = 'kurz') {
  const woche = Math.floor((tag + 3) / 7);
  const wochentag = tag + 3 - woche * 7; // 0 ist Montag
  let n = 0; // Züge bis zum Sieg, 0 bei der ganzen Partie
  let i = tag;
  if (typ === 'kurz')
    [n, i] = wochentag < 3 ? [2, woche * 3 + wochentag] : [3, woche * 4 + wochentag - 3];
  else if (typ === 'lang')
    [n, i] = wochentag < 4 ? [4, woche * 4 + wochentag] : [5, woche * 3 + wochentag - 4];
  const liste = RAETSEL[n || 'partie'];
  const g = engine.stellung(engine.feld(5), engine.liesFiguren(liste[i % liste.length]));
  return {
    tag,
    typ,
    n,
    rest: n,
    g,
    weg: [[], []],
    letzt: null,
    zustand: 'spiel',
    verloren: false, // ganze Partie: laut Coach nicht mehr zu gewinnen
    hilfe: 0,
    versuch: 1,
    nr: 0,
    hist: [],
  };
}

// Tage in Folge mit mindestens einer am selben Tag gelösten Aufgabe
export function serie() {
  const t = heute(),
    ok = (x) => Object.keys(RTYP).some((y) => geloesteRaetsel[raetselSchluessel(x, y)]?.am === x);
  let x = ok(t) ? t : t - 1,
    n = 0;
  while (ok(x)) {
    n++;
    x--;
  }
  return n;
}

// Zugfelder, schlagbare Figuren und Felder des Gegners anzeigen?
export const hilfenAn = () => state.partie.rhilfen !== false;

export function merkeLoesung({ tag, typ, hilfe, versuch }) {
  const k = raetselSchluessel(tag, typ);
  if (!geloesteRaetsel[k]) geloesteRaetsel[k] = { am: heute(), hilfe, versuch };
  schreibe(SCHLUESSEL.raetsel, geloesteRaetsel);
}
