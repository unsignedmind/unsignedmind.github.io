import { bewerte } from './bewertung.js';
import { erreichtGrundreihe } from './brett.js';
import { WERT, WIN } from './konstanten.js';
import { ende, erzeugeZuege, fuehreAus, nimmZurueck } from './regeln.js';

// Alpha-Beta-Suche mit Zeitlimit
export const ZEIT_ABGELAUFEN = Symbol('zeit');
let bis = 0;
let knoten = 0;

export function setzeFrist(ms) {
  knoten = 0;
  bis = Date.now() + ms;
}

export function pruefeZeit() {
  // Ein Signal, kein Fehler: Ein Error-Objekt samt Stacktrace wäre hier unnötig
  if ((++knoten & 511) === 0 && Date.now() > bis) throw ZEIT_ABGELAUFEN;
}

// Führt fn aus, bis es fertig ist oder die Frist abläuft
export function bisFristende(fn) {
  try {
    fn();
  } catch (e) {
    if (e !== ZEIT_ABGELAUFEN) throw e;
  }
}

// Aussichtsreiche Züge zuerst, dann schneidet die Suche früher ab
export const sortiere = (g, ms) => {
  for (const m of ms) {
    const c = m.from >= 0 ? Math.abs(g.b[m.to]) : 0;
    m.o = c
      ? WERT[c] * 10 - WERT[m.t]
      : m.t === 1 && m.from >= 0 && erreichtGrundreihe(g.turn, m.from)
        ? 900
        : 0;
  }
  return ms.sort((a, b) => b.o - a.o);
};

// Wert einer beendeten Partie für die Seite am Zug, sonst null. Schnelle Siege zählen mehr.
function endwert(g, ply) {
  const e = ende(g);
  if (!e) return null;
  return e.sieger < 0 ? 0 : (e.sieger === g.turn ? 1 : -1) * (WIN - ply);
}

// Verfolgt nur noch Schlagzüge, bis die Stellung ruhig ist
export function ruhesuche(g, al, be, ply, d) {
  pruefeZeit();
  const e = endwert(g, ply);
  if (e !== null) return e;
  const w = bewerte(g);
  if (w >= be || d <= 0) return w;
  if (w > al) al = w;
  for (const m of sortiere(g, erzeugeZuege(g, true))) {
    const u = fuehreAus(g, m);
    let v;
    try {
      v = -ruhesuche(g, -be, -al, ply + 1, d - 1);
    } finally {
      nimmZurueck(g, m, u);
    }
    if (v >= be) return v;
    if (v > al) al = v;
  }
  return al;
}

// Wert eines Zuges für die Seite, die ihn macht. Beim Aufstellen kann dieselbe Seite zweimal dran sein.
export function bewerteZug(g, m, d, al, be, ply) {
  const p = g.turn,
    u = fuehreAus(g, m);
  try {
    return g.turn === p ? suche(g, d, al, be, ply) : -suche(g, d, -be, -al, ply);
  } finally {
    nimmZurueck(g, m, u);
  }
}

function suche(g, d, al, be, ply) {
  if (d <= 0) return ruhesuche(g, al, be, ply, 6);
  pruefeZeit();
  const e = endwert(g, ply);
  if (e !== null) return e;
  for (const m of sortiere(g, erzeugeZuege(g))) {
    const v = bewerteZug(g, m, d - 1, al, be, ply + 1);
    if (v >= be) return v;
    if (v > al) al = v;
  }
  return al;
}
