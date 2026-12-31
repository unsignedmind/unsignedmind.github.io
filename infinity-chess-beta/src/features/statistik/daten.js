import { naechsterBot } from '../../data/botelo.js';
import * as engine from '../../engine/index.js';
import { lies, SCHLUESSEL, schreibe } from '../../state/speicher.js';
import { sichern, state } from '../../state/zustand.js';
import { belohnePartie } from '../shop/konto.js';
import { werteElo } from './elo.js';

// {s Siege, n Niederlagen, r Remis, c Siege mit Coach} unter `elo`, dazu serie und best.
// Partien aus der Zeit vor der Elo stehen unter 0 bis 3, der damaligen Stufe des Bots.
export const statistik = lies(SCHLUESSEL.statistik, {});

// Zählt die laufende Partie mit dem Ausgang s, r oder n
function verbuche(ausgang) {
  const { partie } = state;
  partie.gezaehlt = true;
  const l = (statistik.elo = statistik.elo || { s: 0, n: 0, r: 0, c: 0 }),
    sieg = ausgang === 's';
  l[ausgang]++;
  if (sieg && partie.o.hilfe) l.c++;
  statistik.serie = sieg ? (statistik.serie || 0) + 1 : 0;
  statistik.best = Math.max(statistik.best || 0, statistik.serie);
  schreibe(SCHLUESSEL.statistik, statistik);
  if (partie.o.gewertet) partie.wertung = werteElo(partie.o, partie.o.elo, ausgang);
  const { art, n, elo, gewertet, hilfe } = partie.o;
  partie.kronen = belohnePartie({
    ausgang,
    elo: naechsterBot(art, n, elo || 800), // Partien aus der Zeit vor der Elo haben keine
    gewertet,
    coach: hilfe,
  });
}

// Jede Partie gegen den Bot zählt einmal, auch wenn danach zurückgenommen wird
export function zaehle() {
  const e = engine.ende(state.partie.g);
  if (!e || state.partie.gezaehlt || state.partie.o.sp !== 1) return;
  verbuche(e.sieger === 0 ? 's' : e.sieger < 0 ? 'r' : 'n');
}

// Eine abgebrochene gewertete Partie ist verloren
export function gibAuf() {
  verbuche('n');
  sichern();
}
