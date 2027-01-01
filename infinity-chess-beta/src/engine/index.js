// Öffentliche Schnittstelle der Spiellogik. Sie kennt weder DOM noch Spielstand und läuft auf der Seite und im Worker.
import * as brett from './brett.js';
import * as regeln from './regeln.js';

export { QUIET, WIN, SATZ, PREIS, BUDGET, MAXFIG, KOMP, STAERKE } from './konstanten.js';
export { feld } from './brett.js';
export {
  neu,
  kopie,
  stellung,
  gibAuf,
  einigeRemis,
  ende,
  setzen,
  zahl,
  rest,
  leereHaende,
} from './regeln.js';
export { liesFiguren } from './notation.js';
export { bot, verdeckt } from './bot.js';
export { beste } from './analyse.js';
export { rate, beurteile } from './coach.js';
export { remisAntwort, RUHE_FUER_REMIS } from './remis.js';
export { folgen } from './folgen.js';
export { armee } from './armee.js';
export { weglauf, wege } from './wege.js';
export { loesungen, raetselantwort } from './raetsel.js';
export { gabel, raender, uebung, versperrt } from './uebung.js';
export { merkmale } from './merkmale.js';

// Die inneren Funktionen setzen voraus, dass das Brett der Stellung aktiv ist. Von außen übernimmt das diese Hülle.
const mitBrett =
  (fn) =>
  (g, ...args) => {
    brett.aktiviereFeld(g.f);
    return fn(g, ...args);
  };

export const zuege = mitBrett(regeln.erzeugeZuege);
export const mach = mitBrett(regeln.fuehreAus);
export const ziele = mitBrett((g, s, cb) => brett.fuerJedesZiel(g.b, s, cb));
// Feld geradeaus vor einem Bauern auf s, -1 wenn keins
export const vor = mitBrett((g, s) => brett.BAUER_ZUG[g.b[s] < 0 ? 1 : 0][s]);
