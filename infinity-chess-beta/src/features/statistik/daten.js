import * as engine from '../../engine/index.js';
import { lies, SCHLUESSEL, schreibe } from '../../state/speicher.js';
import { state } from '../../state/zustand.js';

// Je Stufe {s Siege, n Niederlagen, r Remis, c Siege mit Coach}, dazu serie und best
export const statistik = lies(SCHLUESSEL.statistik, {});

// Jede Partie gegen den Bot zählt einmal, auch wenn danach zurückgenommen wird
export function zaehle() {
  const e = engine.ende(state.partie.g);
  if (!e || state.partie.gezaehlt || state.partie.o.sp !== 1) return;
  state.partie.gezaehlt = true;
  const l = (statistik[state.partie.o.level] = statistik[state.partie.o.level] || {
      s: 0,
      n: 0,
      r: 0,
      c: 0,
    }),
    sieg = e.sieger === 0;
  l[sieg ? 's' : e.sieger < 0 ? 'r' : 'n']++;
  if (sieg && state.partie.o.hilfe) l.c++;
  statistik.serie = sieg ? (statistik.serie || 0) + 1 : 0;
  statistik.best = Math.max(statistik.best || 0, statistik.serie);
  schreibe(SCHLUESSEL.statistik, statistik);
}
