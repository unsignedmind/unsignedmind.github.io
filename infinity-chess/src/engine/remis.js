// Was der Bot (Seite 1) auf ein Remisangebot antwortet, Hell ist am Zug
import { beste } from './analyse.js';
import { zahl } from './regeln.js';

// So viele Halbzüge ohne Schlagen braucht es, die Hälfte bis zum Auszählen. Sonst holte man sich gegen starke Bots
// gleich nach dem Aufstellen Elo und Kronen für ein Remis.
export const RUHE_FUER_REMIS = 10;
const VORTEIL = 40; // ab hier steht der Bot spürbar besser

// ja, frueh (es wurde gerade erst geschlagen) oder besser (er rechnet sich mehr aus)
export function remisAntwort(g, ms) {
  if (g.quiet < RUHE_FUER_REMIS) return 'frueh';
  const verluste = (p) => g.max[p] - zahl(g, p);
  if (verluste(1) < verluste(0)) return 'besser'; // beim Auszählen gewänne er
  return beste(g, 1, null, ms).liste[0].w < -VORTEIL ? 'besser' : 'ja';
}
