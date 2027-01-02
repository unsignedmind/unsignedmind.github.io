// In der App ist die eigene Seite immer 0 und steht unten, wie gegen den Bot. Der Gast einer Online-Partie sieht deshalb das
// Brett mit vertauschten Zeilen und Seiten. An den Regeln ändert das nichts, Wege und Ränder sind dieselben.
// In der Datenbank steht alles aus Sicht des Erstellers. Zweimal spiegeln ergibt das Original.
import * as engine from '../engine/index.js';
import type { Feld, Seite, Stellung, Zug } from '../state/typen.ts';

export const andere = (p: Seite): Seite => (p ? 0 : 1);

// Feldnummer, -1 und -2 (aufstellen und aussetzen) bleiben
export const spiegleFeld = (n: number, s: number): number =>
  s < 0 ? s : (n - 1 - Math.floor(s / n)) * n + (s % n);

export const spiegleZug = <Z extends Pick<Zug, 'from' | 'to'>>(n: number, m: Z): Z => ({
  ...m,
  from: spiegleFeld(n, m.from),
  to: spiegleFeld(n, m.to),
});

export const spiegleBrett = (n: number, b: readonly number[]): number[] =>
  b.map((_, s) => -b[spiegleFeld(n, s)] || 0);

const spiegleSonderfelder = ({ n, l, p }: Feld): Feld => {
  const um = (s: number) => spiegleFeld(n, s);
  return engine.feld(n, l.map(um), p.map(um));
};

export const spiegleStellung = (g: Stellung): Stellung => ({
  ...g,
  f: spiegleSonderfelder(g.f),
  b: spiegleBrett(g.f.n, g.b),
  turn: andere(g.turn),
  start: andere(g.start),
  hand: [g.hand[1], g.hand[0]],
  max: [g.max[1], g.max[0]],
  ...(g.auf === 0 || g.auf === 1 ? { auf: andere(g.auf) } : {}),
});
