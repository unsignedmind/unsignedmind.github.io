import { naechsterBot } from '../data/botelo.js';
import * as engine from '../engine/index.js';
import type { Ergebnis } from '../lib/kronen.js';
import { baueSpeicherstand, raumJetzt, SCHLUESSEL } from '../state/speicher.ts';
import type { Partie } from '../state/typen.ts';
import { buch, bucheBotpartie, kontostand } from './buchungen.ts';
import { werteElo } from './elo.ts';
import { belohnePartie } from './konto.ts';
import { pruefeStatistik, statistikMit, type Statistik } from './rechnung.ts';

export type { Zaehler } from './rechnung.ts';

const NICHTS: Statistik = {};

export const statistik = baueSpeicherstand<Statistik>({
  schluessel: SCHLUESSEL.statistik,
  ersatz: () => ({}),
  pruefe: pruefeStatistik,
  jeKonto: true,
  imKonto: { quelle: buch, rechne: () => kontostand().statistik ?? NICHTS },
});

function verbuche(partie: Partie, ausgang: Ergebnis): Partie {
  const { o } = partie;
  const elo = naechsterBot(o.art, o.n, o.elo || 800); // Partien aus der Zeit vor der Elo haben keine
  if (raumJetzt() !== null) {
    const { wertung, kronen } = bucheBotpartie({
      ausgang,
      brett: { art: o.art, n: o.n },
      gegner: o.elo ?? 0,
      lohnElo: elo,
      gewertet: !!o.gewertet,
      coach: !!o.hilfe,
    });
    return { ...partie, gezaehlt: true, ...(wertung && { wertung }), kronen };
  }
  statistik.aendere((alt) => statistikMit(alt, ausgang, o.hilfe));
  const gewertet = o.gewertet && o.elo ? { wertung: werteElo(o, o.elo, ausgang) } : {};
  const kronen = belohnePartie({ ausgang, elo, gewertet: o.gewertet, coach: o.hilfe });
  return { ...partie, gezaehlt: true, ...gewertet, kronen };
}

// Jede Partie gegen den Bot zählt einmal, auch wenn danach zurückgenommen wird. Liefert die Partie mit Wertung und Lohn.
export function zaehle(partie: Partie): Partie {
  const e = engine.ende(partie.g);
  if (!e || partie.gezaehlt || partie.o.sp !== 1) return partie;
  return verbuche(partie, e.sieger === 0 ? 's' : e.sieger < 0 ? 'r' : 'n');
}

// Eine abgebrochene gewertete Partie ist verloren. Danach setzePartie und sichern.
export const verbucheNiederlage = (partie: Partie): Partie => verbuche(partie, 'n');
