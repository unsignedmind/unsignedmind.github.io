// Elo und Statistik gegen Bots, reine Funktionen. Gäste und das Online-Konto rechnen damit gleich.
import { ANFANGS_ELO, neueElo } from '../lib/elo.js';
import type { Ergebnis } from '../lib/kronen.js';
import { istObjekt, istZahl } from '../state/speicher.ts';
import type { Einstellung, Eloeintrag, Elowerte } from '../state/typen.ts';

// ---- Elo
export type Brettart = Pick<Einstellung, 'art' | 'n'>;

export const VERLAUF = 50;
const ANFANG: Eloeintrag = {
  elo: ANFANGS_ELO,
  best: ANFANGS_ELO,
  s: 0,
  n: 0,
  r: 0,
  verlauf: [ANFANGS_ELO],
};
const PUNKTE = { s: 1, r: 0.5, n: 0 };

export const brettSchluessel = ({ art, n }: Brettart) => `${art}-${n}`;

export const eloEintrag = (brett: Brettart, werte: Elowerte): Eloeintrag =>
  werte[brettSchluessel(brett)] ?? ANFANG;

export const eloDanach = (x: Eloeintrag, gegner: number, ausgang: Ergebnis): number =>
  neueElo(x.elo, gegner, PUNKTE[ausgang], x.s + x.n + x.r);

// Werte nach einer gewerteten Partie
export function eloMit(
  werte: Elowerte,
  brett: Brettart,
  gegner: number,
  ausgang: Ergebnis,
): Elowerte {
  const alt = eloEintrag(brett, werte);
  const nach = eloDanach(alt, gegner, ausgang);
  return {
    ...werte,
    [brettSchluessel(brett)]: {
      ...alt,
      [ausgang]: alt[ausgang] + 1,
      elo: nach,
      best: Math.max(alt.best, nach),
      verlauf: [...alt.verlauf, nach].slice(-VERLAUF),
    },
  };
}

const istEintrag = (x: unknown): boolean =>
  istObjekt(x) &&
  [x.elo, x.best, x.s, x.n, x.r].every(istZahl) &&
  Array.isArray(x.verlauf) &&
  x.verlauf.length > 0 &&
  x.verlauf.every(istZahl);

export const pruefeElowerte = (x: unknown): Elowerte | null =>
  istObjekt(x)
    ? (Object.fromEntries(Object.entries(x).filter(([, e]) => istEintrag(e))) as Elowerte)
    : null;

// ---- Statistik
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

export const KEINE: Zaehler = { s: 0, n: 0, r: 0, c: 0 };

export function pruefeStatistik(x: unknown): Statistik | null {
  if (!istObjekt(x)) return null;
  const zahl = (y: unknown) => (istZahl(y) ? y : 0);
  return Object.fromEntries(
    Object.entries(x).flatMap(([k, y]): [string, unknown][] => {
      if (k === 'serie' || k === 'best') return istZahl(y) ? [[k, y]] : [];
      if (!istObjekt(y)) return [];
      return [[k, { ...y, s: zahl(y.s), n: zahl(y.n), r: zahl(y.r), c: zahl(y.c) }]];
    }),
  );
}

// Statistik nach einer Partie gegen den Bot
export function statistikMit(alt: Statistik, ausgang: Ergebnis, coach: boolean): Statistik {
  const l = alt.elo ?? KEINE;
  const sieg = ausgang === 's';
  const serie = sieg ? (alt.serie ?? 0) + 1 : 0;
  return {
    ...alt,
    elo: { ...l, [ausgang]: l[ausgang] + 1, c: l.c + (sieg && coach ? 1 : 0) },
    serie,
    best: Math.max(alt.best ?? 0, serie),
  };
}
