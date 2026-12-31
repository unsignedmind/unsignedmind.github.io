// Spielregeln. Eine Stellung g: {f Brett, b Figuren je Feld, turn, start, hand, max, quiet, blind,
// auf Seite, die aufgegeben hat, -1 nach vereinbartem Remis, sonst undefined}.
// Figuren in b: Hell (Seite 0) positiv, Dunkel (Seite 1) negativ. Ein Zug m: {from, to, t Art},
// from -1 heißt aufstellen, -2 heißt aussetzen.
import {
  BAUER_ZUG,
  erreichtGrundreihe,
  feld,
  FREI,
  fuerJedesZiel,
  N,
  NN,
  sonderfeld,
  zone,
} from './brett.js';
import { KOMP, QUIET, SATZ } from './konstanten.js';

// Merkt je Feld die Nummer des letzten Durchgangs und verhindert so doppelte Züge
const marke = new Int32Array(49);
let durchgang = 0;

// Zahl der Figuren auf der Hand
export const rest = (h) => h[1] + h[2] + h[3] + h[4] + h[5];

// start zieht zuerst. Die andere Seite bekommt zum Ausgleich Bauern (im Armee-Modus Punkte) dazu und setzt als Erste.
export function neu(o) {
  const n = o.n || 5,
    modus = o.modus || 'klassisch',
    start = o.start || 0;
  const hand = o.hand ? o.hand.map((h) => h.slice()) : [SATZ[n].slice(), SATZ[n].slice()];
  if (!o.hand) hand[1 - start][1] += KOMP[modus][n];
  const f = o.f || (modus === 'sonder' ? sonderfeld(n) : feld(n)),
    blind = modus === 'blind';
  return {
    f,
    b: Array(n * n).fill(0),
    turn: blind ? 0 : 1 - start,
    start,
    hand,
    max: hand.map(rest),
    quiet: 0,
    blind,
  };
}

export const kopie = (g) => ({
  f: g.f,
  b: g.b.slice(),
  turn: g.turn,
  start: g.start,
  hand: g.hand.map((h) => h.slice()),
  max: g.max,
  quiet: g.quiet,
  blind: g.blind,
  auf: g.auf,
});

// Wird noch aufgestellt?
export const setzen = (g) => rest(g.hand[0]) + rest(g.hand[1]) > 0;

// Zahl der Figuren der Seite p auf dem Brett
export const zahl = (g, p) => {
  let n = 0;
  for (const x of g.b) if (p ? x < 0 : x > 0) n++;
  return n;
};

export function erzeugeZuege(g, nurSchlag) {
  const m = [],
    b = g.b,
    p = g.turn,
    sg = p ? -1 : 1;
  if (setzen(g)) {
    if (nurSchlag) return m;
    const ok = g.blind ? zone(p) : () => true;
    for (let t = 5; t > 0; t--)
      if (g.hand[p][t])
        for (let s = 0; s < NN; s++)
          if (!b[s] && FREI[s] && ok(s) && (t > 1 || (p ? s < NN - N : s >= N)))
            m.push({ from: -1, to: s, t });
    return m;
  }
  for (let s = 0; s < NN; s++) {
    if (b[s] * sg <= 0) continue;
    const t = b[s] * sg,
      k = ++durchgang;
    if (t === 1 && !nurSchlag && BAUER_ZUG[p][s] >= 0 && !b[BAUER_ZUG[p][s]]) {
      m.push({ from: s, to: BAUER_ZUG[p][s], t });
      marke[BAUER_ZUG[p][s]] = k;
    }
    fuerJedesZiel(b, s, (z) => {
      if (marke[z] === k) return;
      marke[z] = k;
      const v = b[z] * sg;
      if (v < 0 || (v === 0 && t > 1 && !nurSchlag)) m.push({ from: s, to: z, t });
    });
  }
  if (!m.length && !nurSchlag) m.push({ from: -2, to: -2, t: 0 });
  return m;
}

// Führt m auf g selbst aus und liefert, was nimmZurueck zum Rückgängigmachen braucht
export function fuehreAus(g, m) {
  const p = g.turn,
    q = 1 - p,
    sg = p ? -1 : 1,
    u = { cap: 0, quiet: g.quiet, turn: p };
  if (m.from === -1) {
    g.b[m.to] = m.t * sg;
    g.hand[p][m.t]--;
    const a = rest(g.hand[p]),
      b = rest(g.hand[q]);
    g.turn = !a && !b ? g.start : g.blind ? (a ? p : q) : b ? q : p;
    return u;
  }
  g.quiet++;
  if (m.from >= 0) {
    u.cap = g.b[m.to];
    if (u.cap) g.quiet = 0;
    g.b[m.to] = (m.t === 1 && erreichtGrundreihe(p, m.from) ? 5 : m.t) * sg;
    g.b[m.from] = 0;
  }
  g.turn = q;
  return u;
}

export function nimmZurueck(g, m, u) {
  const p = (g.turn = u.turn);
  if (m.from === -1) {
    g.b[m.to] = 0;
    g.hand[p][m.t]++;
  } else if (m.from >= 0) {
    g.b[m.from] = m.t * (p ? -1 : 1);
    g.b[m.to] = u.cap;
  }
  g.quiet = u.quiet;
}

// Seite p gibt auf, auch während des Aufstellens
export function gibAuf(g, p) {
  g.auf = p;
}

// Beide Seiten einigen sich auf Remis
export function einigeRemis(g) {
  g.auf = -1;
}

// null = läuft noch, sonst {sieger:0|1|-1, grund}
export function ende(g) {
  if (g.auf < 0) return { sieger: -1, grund: 'einigung' };
  if (g.auf !== undefined) return { sieger: 1 - g.auf, grund: 'aufgabe' };
  if (setzen(g)) return null;
  const a = zahl(g, 0),
    b = zahl(g, 1);
  if (b <= 1) return { sieger: 0, grund: 'figuren' };
  if (a <= 1) return { sieger: 1, grund: 'figuren' };
  const va = g.max[0] - a,
    vb = g.max[1] - b; // Verluste
  if (g.quiet >= QUIET) return { sieger: va < vb ? 0 : vb < va ? 1 : -1, grund: 'ruhe' };
  return null;
}

// Sätze ohne Figuren für beide Seiten
export const leereHaende = () => [Array(6).fill(0), Array(6).fill(0)];

// Fertig aufgestellte Stellung ohne Figuren auf der Hand
export function stellung(f, b, start = 0) {
  const g = { f, b, turn: start, start, hand: leereHaende(), quiet: 0, blind: false };
  return { ...g, max: [zahl(g, 0), zahl(g, 1)] };
}
