// Geometrie des Bretts ohne Rand. Die Tabellen gelten immer für das zuletzt aktivierte Feld; die Suche liest sie
// millionenfach, deshalb stehen sie als Modulvariablen bereit und werden nicht durchgereicht.
import { RICHTUNGEN, SPRINGER } from './konstanten.js';

let schluessel = '';
export let N = 0; // Seitenlänge
export let NN = 0; // Zahl der Felder
let STRAHLEN; // je Art und Feld: Wege von Läufer, Turm und Dame
let SPRUNG; // je Feld: Ziele des Springers
export let BAUER_ZUG; // je Seite und Feld: Feld geradeaus, -1 wenn keins
let BAUER_SCHLAG; // je Seite und Feld: Schlagfelder
export let FREI; // je Feld: weder Loch noch Portal

// Feld in Zeile r, Spalte c, über die Ränder hinweg gerechnet
export const at = (r, c) => (((r % N) + N) % N) * N + (((c % N) + N) % N);

// Brett: {n: Größe, l: Löcher, p: Portalpaar, k: Schlüssel}
export const feld = (n, l = [], p = []) => ({ n, l, p, k: n + '|' + l + '|' + p });

// Tabellen für ein Brett. Wer ein Portal betritt, landet auf dem anderen; Löcher beenden jeden Weg.
export function aktiviereFeld(f) {
  if (f.k === schluessel) return;
  schluessel = f.k;
  N = f.n;
  NN = N * N;
  const loch = new Set(f.l),
    por = new Map(
      f.p.length
        ? [
            [f.p[0], f.p[1]],
            [f.p[1], f.p[0]],
          ]
        : [],
    );
  const land = (z, s) => {
    if (loch.has(z)) return -1;
    const q = por.has(z) ? por.get(z) : z;
    return q === s ? -1 : q;
  };
  STRAHLEN = { 3: [], 4: [], 5: [] };
  SPRUNG = [];
  BAUER_ZUG = [[], []];
  BAUER_SCHLAG = [[], []];
  FREI = [];
  for (let s = 0; s < NN; s++) {
    const r = (s / N) | 0,
      c = s % N;
    FREI[s] = !loch.has(s) && !por.has(s);
    for (const t of [3, 4, 5])
      STRAHLEN[t][s] = RICHTUNGEN[t].map(([a, b]) => {
        const w = [];
        for (let k = 1; k < N; k++) {
          const z = at(r + a * k, c + b * k);
          if (loch.has(z)) break;
          const q = land(z, s);
          if (q >= 0) w.push(q);
          if (por.has(z)) break;
        }
        return w;
      });
    SPRUNG[s] = SPRINGER.map(([a, b]) => land(at(r + a, c + b), s)).filter((z) => z >= 0);
    for (const p of [0, 1]) {
      const v = p ? 1 : -1;
      BAUER_ZUG[p][s] = land(at(r + v, c), s);
      BAUER_SCHLAG[p][s] = [land(at(r + v, c - 1), s), land(at(r + v, c + 1), s)].filter(
        (z) => z >= 0,
      );
    }
  }
}

// Zufällige Sonderfelder: ein Portalpaar und n-3 Löcher, nie direkt nebeneinander
export function sonderfeld(n) {
  for (;;) {
    const s = [];
    while (s.length < n - 1) {
      const z = (Math.random() * n * n) | 0;
      if (!s.includes(z)) s.push(z);
    }
    const d = (a, b) => {
      let r = Math.abs(((a / n) | 0) - ((b / n) | 0)),
        c = Math.abs((a % n) - (b % n));
      r = Math.min(r, n - r);
      c = Math.min(c, n - c);
      return Math.max(r, c);
    };
    if (
      s.every((a, i) => s.every((b, j) => i >= j || d(a, b) > 1)) ||
      (n === 5 &&
        d(s[0], s[1]) > 1 &&
        ((s[0] / n) | 0) !== ((s[1] / n) | 0) &&
        s[0] % n !== s[1] % n)
    )
      return feld(n, s.slice(2), s.slice(0, 2));
  }
}

// Zieht ein Bauer der Seite p von hier aus über den gegnerischen Rand?
export const erreichtGrundreihe = (p, from) => (p ? from >= NN - N : from < N);

// Blind-Modus: Prüfung, ob ein Feld in der eigenen Hälfte der Seite p liegt
export const zone = (p) => {
  const h = ((N - 1) >> 1) * N;
  return p ? (s) => s < h : (s) => s >= NN - h;
};

// Ruft cb für jedes Feld auf, das die Figur auf s angreift oder deckt. Felder können mehrfach vorkommen.
export function fuerJedesZiel(b, s, cb) {
  const x = b[s],
    t = Math.abs(x),
    p = x < 0 ? 1 : 0;
  if (t === 1) for (const z of BAUER_SCHLAG[p][s]) cb(z);
  else if (t === 2) for (const z of SPRUNG[s]) cb(z);
  else
    for (const ray of STRAHLEN[t][s])
      for (const z of ray) {
        cb(z);
        if (b[z]) break;
      }
}
