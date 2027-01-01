import { naechsterBot } from '../data/botelo.js';
import * as engine from '../engine/index.js';
import type { Ergebnis } from '../lib/kronen.js';
import { baueSpeicherstand, istObjekt, istZahl, SCHLUESSEL } from '../state/speicher.ts';
import type { Partie } from '../state/typen.ts';
import { werteElo } from './elo.ts';
import { belohnePartie } from './konto.ts';

// s Siege, n Niederlagen, r Remis, c Siege mit Coach
export interface Zaehler {
  readonly s: number;
  readonly n: number;
  readonly r: number;
  readonly c: number;
}
// Partien aus der Zeit vor der Elo stehen unter 0 bis 3, der damaligen Stufe des Bots
export type Statistik = { readonly [stufe in 'elo' | '0' | '1' | '2' | '3']?: Zaehler } & {
  readonly serie?: number;
  readonly best?: number;
};

export const statistik = baueSpeicherstand<Statistik>({
  schluessel: SCHLUESSEL.statistik,
  ersatz: () => ({}),
  pruefe(x) {
    if (!istObjekt(x)) return null;
    const zahl = (y: unknown) => (istZahl(y) ? y : 0);
    return Object.fromEntries(
      Object.entries(x).flatMap(([k, y]): [string, unknown][] => {
        if (k === 'serie' || k === 'best') return istZahl(y) ? [[k, y]] : [];
        if (!istObjekt(y)) return [];
        return [[k, { ...y, s: zahl(y.s), n: zahl(y.n), r: zahl(y.r), c: zahl(y.c) }]];
      }),
    );
  },
});

function verbuche(partie: Partie, ausgang: Ergebnis): Partie {
  const { o } = partie;
  const sieg = ausgang === 's';
  statistik.aendere((alt) => {
    const l = alt.elo ?? { s: 0, n: 0, r: 0, c: 0 };
    const serie = sieg ? (alt.serie ?? 0) + 1 : 0;
    return {
      ...alt,
      elo: { ...l, [ausgang]: l[ausgang] + 1, c: l.c + (sieg && o.hilfe ? 1 : 0) },
      serie,
      best: Math.max(alt.best ?? 0, serie),
    };
  });
  const gewertet = o.gewertet && o.elo ? { wertung: werteElo(o, o.elo, ausgang) } : {};
  const kronen = belohnePartie({
    ausgang,
    elo: naechsterBot(o.art, o.n, o.elo || 800), // Partien aus der Zeit vor der Elo haben keine
    gewertet: o.gewertet,
    coach: o.hilfe,
  });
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
