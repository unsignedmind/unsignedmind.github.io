import { MAXFIG, PREIS } from './konstanten.js';

// Armee für den Bot: zufällig einkaufen, stärkere Bots lassen keine Punkte liegen
export function armee(n, budget, staerke) {
  for (let i = 0; ; i++) {
    const h = [0, 0, 0, 0, 0, 0];
    let p = budget,
      k = 0;
    while (k < MAXFIG[n]) {
      const w = [1, 1, 2, 2, 3, 3, 4, 4, 5].filter((t) => PREIS[t] <= p);
      if (!w.length) break;
      const t = w[(Math.random() * w.length) | 0];
      h[t]++;
      p -= PREIS[t];
      k++;
    }
    if (i > 200 || (k >= 4 && (p === 0 || staerke < 0.5 || (staerke < 1.5 && p < 3)))) return h;
  }
}
