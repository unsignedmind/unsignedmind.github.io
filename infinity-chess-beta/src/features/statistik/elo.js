import { ANFANGS_ELO, neueElo } from '../../lib/elo.js';
import { lies, SCHLUESSEL, schreibe } from '../../state/speicher.js';

// Je Modus und Brettgröße, etwa klassisch-5: {elo, best, s Siege, n Niederlagen, r Remis, verlauf: letzte Werte samt Anfang}
const wertung = lies(SCHLUESSEL.elo, {});
const VERLAUF = 50;

const schluessel = ({ art, n }) => `${art}-${n}`;

// Eigene Elo auf einem Brett {art, n}
export const eloStand = (brett) =>
  wertung[schluessel(brett)] || {
    elo: ANFANGS_ELO,
    best: ANFANGS_ELO,
    s: 0,
    n: 0,
    r: 0,
    verlauf: [ANFANGS_ELO],
  };

const PUNKTE = { s: 1, r: 0.5, n: 0 };

// Elo nach einem Ausgang (s, r oder n) gegen einen Bot, ohne etwas zu ändern
export function eloNach(brett, gegner, ausgang) {
  const x = eloStand(brett);
  return neueElo(x.elo, gegner, PUNKTE[ausgang], x.s + x.n + x.r);
}

// Wertet eine Partie und liefert {vor, nach}
export function werteElo(brett, gegner, ausgang) {
  const alt = eloStand(brett),
    nach = eloNach(brett, gegner, ausgang);
  wertung[schluessel(brett)] = {
    ...alt,
    [ausgang]: alt[ausgang] + 1,
    elo: nach,
    best: Math.max(alt.best, nach),
    verlauf: [...alt.verlauf, nach].slice(-VERLAUF),
  };
  schreibe(SCHLUESSEL.elo, wertung);
  return { vor: alt.elo, nach };
}
