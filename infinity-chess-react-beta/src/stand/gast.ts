// Der Gast-Stand als Buchungen für das Online-Konto, reine Funktionen
import { DABEI, schluessel, type Warenart } from '../data/shop.js';
import { JE_RAETSEL } from '../lib/kronen.js';
import type { Elowerte } from '../state/typen.ts';
import type { Konto } from './konto.ts';
import type { Auswahl, Buchung } from './kontostand.ts';
import type { Loesungen } from './raetsel.ts';
import { VERLAUF, type Statistik, type Zaehler } from './rechnung.ts';

interface Gast {
  readonly konto: Konto;
  readonly statistik: Statistik;
  readonly elo: Elowerte;
  readonly loesungen: Loesungen;
}

// Was die Regeln der Datenbank ablehnen würden, hielte die ganze Übernahme auf
const ganz = (x: number): number => Math.max(0, Math.trunc(x));
const ganzeZaehler = ({ s, n, r, c }: Zaehler): Zaehler => ({
  s: ganz(s),
  n: ganz(n),
  r: ganz(r),
  c: ganz(c),
});

function ganzeStatistik(x: Statistik): Statistik {
  const neu: Record<string, unknown> = { serie: ganz(x.serie ?? 0), best: ganz(x.best ?? 0) };
  for (const k of ['elo', '0', '1', '2', '3'] as const) {
    const z = x[k];
    if (z) neu[k] = ganzeZaehler(z);
  }
  return neu;
}

const ganzeElo = (werte: Elowerte): Elowerte =>
  Object.fromEntries(
    Object.entries(werte)
      .filter(([brett]) => /^(klassisch|zufall|armee|blind|sonder)-[567]$/.test(brett))
      .map(([brett, e]) => [
        brett,
        {
          elo: ganz(e.elo),
          best: ganz(e.best),
          s: ganz(e.s),
          n: ganz(e.n),
          r: ganz(e.r),
          verlauf: e.verlauf.slice(-VERLAUF).map(ganz),
        },
      ]),
  );

const eigeneAuswahl = (k: Konto): Auswahl =>
  Object.fromEntries(
    (Object.keys(DABEI) as Warenart[])
      .filter((art) => k[art] !== DABEI[art] && k.gekauft.includes(schluessel({ art, id: k[art] })))
      .map((art) => [art, k[art]]),
  );

// Kronen aus Rätseln gehen einzeln, damit dasselbe Rätsel nicht auf zwei Geräten zählt, zusammen aber höchstens so viele,
// wie noch da sind: Ausgegebenes steckt in den Waren.
export function packeGast(g: Gast, kennung: string, am: number): readonly Buchung[] {
  let rest = ganz(g.konto.stand);
  const raetsel = Object.entries(g.loesungen)
    .filter(([k, l]) => l.kronen && /^\d+(-(lang|partie))?$/.test(k))
    .sort(([, a], [, b]) => a.am - b.am)
    .map(([k, l]): Buchung => {
      const kronen = rest >= JE_RAETSEL ? JE_RAETSEL : 0;
      rest -= kronen;
      return { art: 'raetsel', id: 'r-' + k, kronen, am, tag: ganz(l.am) };
    });
  const waren = g.konto.gekauft.filter((w) => /^(brett|figuren|app)-[a-z0-9]+$/.test(w));
  const leer =
    !rest && !waren.length && !Object.keys(g.statistik).length && !Object.keys(g.elo).length;
  if (leer) return raetsel;
  return [
    ...raetsel,
    {
      art: 'gast',
      id: 'g-' + kennung,
      kronen: rest,
      am,
      stand: {
        waren,
        auswahl: eigeneAuswahl(g.konto),
        tag: ganz(g.konto.tag),
        siege: ganz(g.konto.siege),
        raetsel: ganz(g.konto.raetsel),
        statistik: ganzeStatistik(g.statistik),
        elo: ganzeElo(g.elo),
      },
    },
  ];
}
