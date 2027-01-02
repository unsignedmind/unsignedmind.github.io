import type { Ergebnis } from '../lib/kronen.js';
import { baueSpeicherstand, SCHLUESSEL } from '../state/speicher.ts';
import type { Eloeintrag, Elowerte, Wertung } from '../state/typen.ts';
import { buch, kontostand } from './buchungen.ts';
import { eloDanach, eloEintrag, eloMit, pruefeElowerte, type Brettart } from './rechnung.ts';

export { brettSchluessel, VERLAUF, type Brettart } from './rechnung.ts';

const NICHTS: Elowerte = {};

// Gegen Bots. Online steht in anmeldungLager.werte, eloStand liest auch das.
export const eloWerte = baueSpeicherstand<Elowerte>({
  schluessel: SCHLUESSEL.elo,
  ersatz: () => ({}),
  pruefe: pruefeElowerte,
  jeKonto: true,
  imKonto: { quelle: buch, rechne: () => kontostand().elo ?? NICHTS },
});

// Eigene Elo auf einem Brett {art, n}
export const eloStand = (brett: Brettart, werte = eloWerte.lies()): Eloeintrag =>
  eloEintrag(brett, werte);

// Elo nach einem Ausgang gegen einen Bot, ohne etwas zu ändern
export const eloNach = (
  brett: Brettart,
  gegner: number,
  ausgang: Ergebnis,
  werte = eloWerte.lies(),
): number => eloDanach(eloStand(brett, werte), gegner, ausgang);

// Wertet die Partie eines Gasts
export function werteElo(brett: Brettart, gegner: number, ausgang: Ergebnis): Wertung {
  let wertung: Wertung = { vor: 0, nach: 0 };
  eloWerte.aendere((werte) => {
    const neu = eloMit(werte, brett, gegner, ausgang);
    wertung = { vor: eloStand(brett, werte).elo, nach: eloStand(brett, neu).elo };
    return neu;
  });
  return wertung;
}
