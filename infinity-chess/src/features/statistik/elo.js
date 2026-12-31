import { ANFANGS_ELO, neueElo } from '../../lib/elo.js';
import { lies, SCHLUESSEL, schreibe } from '../../state/speicher.js';

// Je Modus {elo, best, s Siege, n Niederlagen, r Remis, verlauf: letzte Werte samt Anfang}
const wertung = lies(SCHLUESSEL.elo, {});
const VERLAUF = 50;

export const eloStand = (art) =>
  wertung[art] || { elo: ANFANGS_ELO, best: ANFANGS_ELO, s: 0, n: 0, r: 0, verlauf: [ANFANGS_ELO] };

const PUNKTE = { s: 1, r: 0.5, n: 0 };

// Elo nach einem Ausgang (s, r oder n) gegen einen Bot, ohne etwas zu ändern
export function eloNach(art, gegner, ausgang) {
  const x = eloStand(art);
  return neueElo(x.elo, gegner, PUNKTE[ausgang], x.s + x.n + x.r);
}

// Wertet eine Partie und liefert {vor, nach}
export function werteElo(art, gegner, ausgang) {
  const alt = eloStand(art),
    nach = eloNach(art, gegner, ausgang);
  wertung[art] = {
    ...alt,
    [ausgang]: alt[ausgang] + 1,
    elo: nach,
    best: Math.max(alt.best, nach),
    verlauf: [...alt.verlauf, nach].slice(-VERLAUF),
  };
  schreibe(SCHLUESSEL.elo, wertung);
  return { vor: alt.elo, nach };
}
