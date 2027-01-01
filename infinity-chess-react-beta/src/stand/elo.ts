import { ANFANGS_ELO, neueElo } from '../lib/elo.js';
import type { Ergebnis } from '../lib/kronen.js';
import { baueSpeicherstand, istObjekt, istZahl, SCHLUESSEL } from '../state/speicher.ts';
import type { Einstellung, Wertung } from '../state/typen.ts';

// s Siege, n Niederlagen, r Remis, verlauf: letzte Werte samt Anfang
export interface Eloeintrag {
  readonly elo: number;
  readonly best: number;
  readonly s: number;
  readonly n: number;
  readonly r: number;
  readonly verlauf: readonly number[];
}
export type Brettart = Pick<Einstellung, 'art' | 'n'>;

const istEintrag = (x: unknown): boolean =>
  istObjekt(x) &&
  [x.elo, x.best, x.s, x.n, x.r].every(istZahl) &&
  Array.isArray(x.verlauf) &&
  x.verlauf.length > 0 &&
  x.verlauf.every(istZahl);

// Je Modus und Brettgröße ein Eintrag, etwa unter klassisch-5
export const eloWerte = baueSpeicherstand<Readonly<Record<string, Eloeintrag>>>({
  schluessel: SCHLUESSEL.elo,
  ersatz: () => ({}),
  pruefe: (x) =>
    istObjekt(x)
      ? (Object.fromEntries(Object.entries(x).filter(([, e]) => istEintrag(e))) as Record<
          string,
          Eloeintrag
        >)
      : null,
});

const VERLAUF = 50;
const ANFANG: Eloeintrag = {
  elo: ANFANGS_ELO,
  best: ANFANGS_ELO,
  s: 0,
  n: 0,
  r: 0,
  verlauf: [ANFANGS_ELO],
};
const PUNKTE = { s: 1, r: 0.5, n: 0 };

const schluessel = ({ art, n }: Brettart) => `${art}-${n}`;

// Eigene Elo auf einem Brett {art, n}
export const eloStand = (brett: Brettart, werte = eloWerte.lies()): Eloeintrag =>
  werte[schluessel(brett)] ?? ANFANG;

const nachPartie = (x: Eloeintrag, gegner: number, ausgang: Ergebnis) =>
  neueElo(x.elo, gegner, PUNKTE[ausgang], x.s + x.n + x.r);

// Elo nach einem Ausgang gegen einen Bot, ohne etwas zu ändern
export const eloNach = (
  brett: Brettart,
  gegner: number,
  ausgang: Ergebnis,
  werte = eloWerte.lies(),
): number => nachPartie(eloStand(brett, werte), gegner, ausgang);

// Wertet eine Partie
export function werteElo(brett: Brettart, gegner: number, ausgang: Ergebnis): Wertung {
  let wertung: Wertung = { vor: 0, nach: 0 };
  eloWerte.aendere((werte) => {
    const alt = eloStand(brett, werte);
    const nach = nachPartie(alt, gegner, ausgang);
    wertung = { vor: alt.elo, nach };
    return {
      ...werte,
      [schluessel(brett)]: {
        ...alt,
        [ausgang]: alt[ausgang] + 1,
        elo: nach,
        best: Math.max(alt.best, nach),
        verlauf: [...alt.verlauf, nach].slice(-VERLAUF),
      },
    };
  });
  return wertung;
}
