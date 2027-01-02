// Drei Tagesrätsel pro Tag, für alle Spieler dieselben, und die gelösten auf diesem Gerät
import { RAETSEL } from '../data/tagesraetsel.js';
import * as engine from '../engine/index.js';
import { heute } from '../lib/zeit.ts';
import { baueSpeicherstand, istObjekt, istZahl, raumJetzt, SCHLUESSEL } from '../state/speicher.ts';
import type { Raetsel, Raetseltyp } from '../state/typen.ts';
import { belohneRaetsel } from './konto.ts';

interface Loesung {
  readonly am: number; // Tag
  readonly hilfe: number;
  readonly versuch: number;
  readonly kronen?: number; // nur beim Gast: Das Konto darf dasselbe Rätsel nicht noch einmal belohnen
}
export type Loesungen = Readonly<Record<string, Loesung>>;

export const RAETSELTYPEN: readonly Raetseltyp[] = ['kurz', 'lang', 'partie'];

export const loesungen = baueSpeicherstand<Loesungen>({
  schluessel: SCHLUESSEL.raetsel,
  ersatz: () => ({}),
  pruefe: (x) =>
    istObjekt(x)
      ? (Object.fromEntries(
          Object.entries(x).filter(([, y]) => istObjekt(y) && istZahl(y.am)),
        ) as unknown as Loesungen)
      : null,
  jeKonto: true,
});

const raetselSchluessel = (tag: number, typ: Raetseltyp): string =>
  typ === 'kurz' ? String(tag) : tag + '-' + typ;

export const loesungVon = (
  tag: number,
  typ: Raetseltyp,
  l = loesungen.lies(),
): Loesung | undefined => l[raetselSchluessel(tag, typ)];

// Zahl der gelösten Aufgaben eines Tages
export const geloest = (tag: number, l = loesungen.lies()): number =>
  RAETSELTYPEN.filter((t) => loesungVon(tag, t, l)).length;

// kurz: Montag bis Mittwoch in 2 Zügen, sonst 3. lang: Montag bis Donnerstag in 4, sonst 5. partie: ganze Partie
export function raetselVom(tag: number, typ: Raetseltyp = 'kurz'): Raetsel {
  const woche = Math.floor((tag + 3) / 7);
  const wochentag = tag + 3 - woche * 7; // 0 ist Montag
  let n = 0; // Züge bis zum Sieg, 0 bei der ganzen Partie
  let i = tag;
  if (typ === 'kurz')
    [n, i] = wochentag < 3 ? [2, woche * 3 + wochentag] : [3, woche * 4 + wochentag - 3];
  else if (typ === 'lang')
    [n, i] = wochentag < 4 ? [4, woche * 4 + wochentag] : [5, woche * 3 + wochentag - 4];
  const liste = RAETSEL[n || 'partie'];
  return {
    tag,
    typ,
    n,
    rest: n,
    g: engine.stellung(engine.feld(5), engine.liesFiguren(liste[i % liste.length])),
    weg: [[], []],
    letzt: null,
    zustand: 'spiel',
    verloren: false,
    hilfe: 0,
    versuch: 1,
    hist: [],
    rat: null,
    kommentar: null,
    sucht: false,
    wendeSucht: false,
    warum: null,
    zu: false,
    kronen: 0,
    erfolg: null,
    konfetti: [],
  };
}

// Tage in Folge mit mindestens einer am selben Tag gelösten Aufgabe
export function serie(l = loesungen.lies()): number {
  const t = heute();
  const ok = (x: number) => RAETSELTYPEN.some((y) => loesungVon(x, y, l)?.am === x);
  let x = ok(t) ? t : t - 1;
  let n = 0;
  while (ok(x)) {
    n++;
    x--;
  }
  return n;
}

// Längste Serie überhaupt
export function besteSerie(l = loesungen.lies()): number {
  const tage = new Set(
    Object.entries(l)
      .filter(([k, x]) => parseInt(k) === x.am)
      .map(([, x]) => x.am),
  );
  let best = 0;
  for (const tag of tage) {
    if (tage.has(tag - 1)) continue;
    let n = 1;
    while (tage.has(tag + n)) n++;
    best = Math.max(best, n);
  }
  return best;
}

// Liefert die Kronen dafür, für schon gelöste keine
export function merkeLoesung({
  tag,
  typ,
  hilfe,
  versuch,
}: Pick<Raetsel, 'tag' | 'typ' | 'hilfe' | 'versuch'>): number {
  let neu = false;
  loesungen.aendere((l) => {
    if (loesungVon(tag, typ, l)) return l;
    neu = true;
    return { ...l, [raetselSchluessel(tag, typ)]: { am: heute(), hilfe, versuch } };
  });
  if (!neu) return 0;
  const schluessel = raetselSchluessel(tag, typ);
  const kronen = belohneRaetsel(schluessel);
  if (kronen && raumJetzt() === null)
    loesungen.aendere((l) => ({ ...l, [schluessel]: { ...l[schluessel], kronen } }));
  return kronen;
}
