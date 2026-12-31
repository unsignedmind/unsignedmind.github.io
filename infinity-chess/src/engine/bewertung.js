import { fuerJedesZiel, N, NN } from './brett.js';
import { WERT } from './konstanten.js';
import { setzen } from './regeln.js';

// Je Seite und Feld: Zahl der Angreifer und Wert des billigsten. Wiederverwendet, damit die Suche nichts anlegt.
const angreifer = [new Int8Array(49), new Int8Array(49)];
const billigster = [new Int16Array(49), new Int16Array(49)];

// Bewertung aus Sicht der Seite am Zug: Material, Beweglichkeit, Bauernweg, hängende Figuren
export function bewerte(g) {
  const b = g.b,
    sc = [0, 0];
  for (const p of [0, 1]) {
    angreifer[p].fill(0);
    billigster[p].fill(999);
  }
  for (let s = 0; s < NN; s++) {
    const x = b[s];
    if (!x) continue;
    const p = x < 0 ? 1 : 0,
      t = Math.abs(x),
      v = WERT[t];
    let mob = 0;
    fuerJedesZiel(b, s, (z) => {
      mob++;
      angreifer[p][z]++;
      if (v < billigster[p][z]) billigster[p][z] = v;
    });
    sc[p] += v + mob * 3;
    if (t === 1) sc[p] += Math.max(0, 4 - (p ? N - 1 - ((s / N) | 0) : (s / N) | 0)) * 14;
  }
  const zuerst = setzen(g) ? g.start : g.turn;
  for (let s = 0; s < NN; s++) {
    const x = b[s];
    if (!x) continue;
    const p = x < 0 ? 1 : 0,
      q = 1 - p,
      v = WERT[Math.abs(x)];
    if (!angreifer[q][s]) continue;
    const verlust = angreifer[p][s] ? Math.max(0, v - billigster[q][s]) : v;
    sc[p] -= verlust * (q === zuerst ? 0.5 : 0.15);
  }
  return sc[g.turn] - sc[1 - g.turn];
}
