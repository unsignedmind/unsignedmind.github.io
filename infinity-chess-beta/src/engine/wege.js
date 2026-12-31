import { aktiviereFeld, at, N } from './brett.js';
import { RICHTUNGEN, SPRINGER } from './konstanten.js';

// Weg einer Figur in Schritten [dr, dc], null bei einem Sprung durchs Portal
export function weglauf(g, m) {
  aktiviereFeld(g.f);
  const r = (m.from / N) | 0,
    c = m.from % N,
    v = g.b[m.from] < 0 ? 1 : -1,
    P = g.f.p,
    L = g.f.l;
  let best = null;
  if (m.t < 3) {
    for (const [a, d] of m.t === 1
      ? [
          [v, 0],
          [v, 1],
          [v, -1],
        ]
      : SPRINGER)
      if (at(r + a, c + d) === m.to && !P.includes(m.to)) return [a, d];
  } else
    for (const [a, d] of RICHTUNGEN[m.t])
      for (let k = 1; k < N; k++) {
        const z = at(r + a * k, c + d * k);
        if (L.includes(z) || P.includes(z)) break;
        if (z === m.to) {
          if (!best || k < best[2]) best = [a * k, d * k, k];
          break;
        }
        if (g.b[z]) break;
      }
  return best;
}

// Felder, die eine Figur geradewegs erreicht, als [Zeile, Spalte] ohne Umlauf: Werte unter 0 oder ab n liegen jenseits des Randes
export function wege(g, s) {
  aktiviereFeld(g.f);
  const x = g.b[s],
    t = Math.abs(x),
    v = x < 0 ? 1 : -1,
    r = (s / N) | 0,
    c = s % N,
    w = [];
  if (t < 3) {
    for (const [a, d] of t === 1
      ? [
          [v, 0],
          [v, -1],
          [v, 1],
        ]
      : SPRINGER)
      if (!g.f.l.includes(at(r + a, c + d))) w.push([r + a, c + d]);
  } else
    for (const [a, d] of RICHTUNGEN[t])
      for (let k = 1; k < N; k++) {
        const z = at(r + a * k, c + d * k);
        if (g.f.l.includes(z)) break;
        w.push([r + a * k, c + d * k]);
        if (g.b[z] || g.f.p.includes(z)) break;
      }
  return w;
}
