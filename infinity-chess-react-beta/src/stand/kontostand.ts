// Stand des Online-Kontos und die Buchungen, die ihn ändern. Reine Funktionen: Anzeige auf dem Gerät und Schreiben auf dem
// Server rechnen mit denselben. Ablauf in ONLINE.md unter „Abgleich“.
import type { Warenart } from '../data/shop.js';
import type { Ergebnis } from '../lib/kronen.js';
import { istObjekt, istZahl } from '../state/speicher.ts';
import type { Eloeintrag, Elowerte, Modus } from '../state/typen.ts';
import type { Archivpartie } from './archivpartie.ts';
import {
  eloMit,
  KEINE,
  pruefeElowerte,
  pruefeStatistik,
  statistikMit,
  type Brettart,
  type Statistik,
  type Zaehler,
} from './rechnung.ts';

export type Auswahl = Readonly<Partial<Record<Warenart, string>>>;

// konto/$uid
export interface Kontostand {
  readonly nr: number; // zählt die Buchungen. Damit erkennen die Regeln, dass aus dem neuesten Stand gerechnet wurde.
  readonly stand: number; // Kronen, nie unter 0
  readonly letzte: string; // id der letzten Buchung
  readonly tag: number; // siege und raetsel gelten für diesen Tag
  readonly siege: number;
  readonly raetsel: number;
  readonly partien: number; // je abgelegt, bestimmt den Platz der nächsten
  readonly waren?: Readonly<Record<string, true>>;
  readonly auswahl?: Auswahl;
  readonly statistik?: Statistik;
  readonly elo?: Elowerte;
}

// Was ein Gast mitbringt. Erfolge, Rätsel und Lernen gehören nicht dazu, sie lassen sich beliebig oft zusammenführen.
export interface Gaststand {
  readonly waren: readonly string[];
  readonly auswahl: Auswahl; // nur, was nicht von Anfang an dabei ist
  readonly tag: number;
  readonly siege: number;
  readonly raetsel: number;
  readonly statistik: Statistik;
  readonly elo: Elowerte;
}

// id ist die Kennung in der Datenbank. kronen stehen mit der Buchung fest und werden nie neu berechnet.
interface Posten {
  readonly id: string;
  readonly kronen: number;
  readonly am: number; // Zeit am Gerät
}
export type Buchung = Posten &
  (
    | {
        readonly art: 'bot'; // p-<gerät>-<Zeitpunkt>
        readonly tag: number; // siehe heute()
        readonly ausgang: Ergebnis;
        readonly brett: Brettart;
        readonly gegner: number; // Elo des Bots
        readonly gewertet: boolean;
        readonly coach: boolean;
      }
    | { readonly art: 'online'; readonly tag: number; readonly sieg: boolean } // o-<pid>
    | { readonly art: 'raetsel'; readonly tag: number } // r-<Schlüssel der Lösung>
    | { readonly art: 'ware' } // w-<Schlüssel der Ware>, kronen negativ
    | { readonly art: 'archiv'; readonly partie: Archivpartie } // a-<gerät>-<Kennung im Archiv>, kronen 0
    | { readonly art: 'gast'; readonly stand: Gaststand } // g-<Kennung des Gast-Stands>
  );

export const LEER: Kontostand = {
  nr: 0,
  stand: 0,
  letzte: '',
  tag: 0,
  siege: 0,
  raetsel: 0,
  partien: 0,
};

// ---- Rechnen
// Zähler eines früheren Tages gelten nicht mehr, und Nachgereichtes von gestern ändert die von heute nicht
function amTag(k: Kontostand, tag: number, f: (k: Kontostand) => Partial<Kontostand>): Kontostand {
  if (tag < k.tag) return k;
  const heute = tag > k.tag ? { ...k, tag, siege: 0, raetsel: 0 } : k;
  return { ...heute, ...f(heute) };
}

export const wareAus = (b: { readonly id: string }): string => b.id.slice(2);

function addiere(a: Zaehler = KEINE, b: Zaehler = KEINE): Zaehler {
  return { s: a.s + b.s, n: a.n + b.n, r: a.r + b.r, c: a.c + b.c };
}

function statistikZusammen(a: Statistik, b: Statistik): Statistik {
  const neu: Record<string, unknown> = {
    serie: Math.max(a.serie ?? 0, b.serie ?? 0),
    best: Math.max(a.best ?? 0, b.best ?? 0),
  };
  for (const k of ['elo', '0', '1', '2', '3'] as const)
    if (a[k] || b[k]) neu[k] = addiere(a[k], b[k]);
  return neu;
}

// Hat das Konto schon eine Elo auf dem Brett, bleibt sie samt Verlauf
const eloZusammen = (a: Eloeintrag | undefined, b: Eloeintrag): Eloeintrag =>
  a
    ? { ...a, best: Math.max(a.best, b.best), s: a.s + b.s, n: a.n + b.n, r: a.r + b.r }
    : { elo: b.elo, best: b.best, s: b.s, n: b.n, r: b.r, verlauf: b.verlauf };

function mitGast(k: Kontostand, g: Gaststand): Kontostand {
  const elo = { ...k.elo };
  for (const [brett, e] of Object.entries(g.elo)) elo[brett] = eloZusammen(elo[brett], e);
  return {
    ...amTag(k, g.tag, (h) => ({
      siege: h.siege + g.siege,
      // Belohnte Rätsel kommen auch einzeln an und haben dabei schon gezählt
      raetsel: Math.max(h.raetsel, g.raetsel),
    })),
    waren: { ...k.waren, ...Object.fromEntries(g.waren.map((w) => [w, true as const])) },
    auswahl: { ...g.auswahl, ...k.auswahl },
    statistik: statistikZusammen(k.statistik ?? {}, g.statistik),
    elo,
  };
}

// Stand nach der Buchung. null: Sie verfällt, weil der Stand nicht reicht oder die Ware schon da ist.
export function nachBuchung(alt: Kontostand | null, b: Buchung): Kontostand | null {
  const k = alt ?? LEER;
  const stand = k.stand + b.kronen;
  if (stand < 0) return null;
  const neu: Kontostand = { ...k, nr: k.nr + 1, letzte: b.id, stand };
  switch (b.art) {
    case 'bot':
      return {
        ...amTag(neu, b.tag, (h) => ({ siege: h.siege + (b.ausgang === 's' ? 1 : 0) })),
        statistik: statistikMit(k.statistik ?? {}, b.ausgang, b.coach),
        ...(b.gewertet && { elo: eloMit(k.elo ?? {}, b.brett, b.gegner, b.ausgang) }),
      };
    case 'online':
      return amTag(neu, b.tag, (h) => ({ siege: h.siege + (b.sieg ? 1 : 0) }));
    case 'raetsel':
      return amTag(neu, b.tag, (h) => ({ raetsel: h.raetsel + 1 }));
    case 'ware':
      if (k.waren?.[wareAus(b)]) return null;
      return { ...neu, waren: { ...k.waren, [wareAus(b)]: true } };
    case 'archiv':
      return { ...neu, partien: k.partien + 1 };
    case 'gast':
      return mitGast(neu, b.stand);
  }
}

// Gutschriften gehen vor Käufen raus, sonst in der Reihenfolge des Entstehens
export const geordnet = (offen: readonly Buchung[]): readonly Buchung[] => [
  ...offen.filter((b) => b.art !== 'ware'),
  ...offen.filter((b) => b.art === 'ware'),
];

// Letzter Serverstand mit allem, was noch aussteht
export const mitOffenen = (k: Kontostand | null, offen: readonly Buchung[]): Kontostand =>
  geordnet(offen).reduce<Kontostand>((x, b) => nachBuchung(x, b) ?? x, k ?? LEER);

// ---- Lesen. Die Datenbank macht aus Schlüsseln wie 0, 1, 2 eine Liste und kennt nichts Leeres.
export const alsObjekt = (x: unknown): Record<string, unknown> =>
  Array.isArray(x)
    ? Object.fromEntries(Object.entries(x).filter(([, y]) => y !== null && y !== undefined))
    : istObjekt(x)
      ? x
      : {};

export function liesKontostand(x: unknown): Kontostand | null {
  if (!istObjekt(x) || !istZahl(x.nr)) return null;
  const zahl = (y: unknown) => (istZahl(y) ? y : 0);
  const auswahl = Object.entries(alsObjekt(x.auswahl)).filter(([, id]) => typeof id === 'string');
  return {
    nr: x.nr,
    stand: Math.max(0, zahl(x.stand)),
    letzte: typeof x.letzte === 'string' ? x.letzte : '',
    tag: zahl(x.tag),
    siege: zahl(x.siege),
    raetsel: zahl(x.raetsel),
    partien: zahl(x.partien),
    waren: Object.fromEntries(Object.keys(alsObjekt(x.waren)).map((w) => [w, true as const])),
    auswahl: Object.fromEntries(auswahl) as Auswahl,
    statistik: pruefeStatistik(alsObjekt(x.statistik)) ?? {},
    elo: pruefeElowerte(alsObjekt(x.elo)) ?? {},
  };
}

// ---- Fortschritt: lässt sich in beliebiger Reihenfolge und beliebig oft zusammenführen, siehe fortschritt.ts
export interface Verdienst {
  readonly stufe: number;
  readonly am: number; // Zeitpunkt, dazu die Partie, in der es gelang
  readonly art?: Modus;
  readonly n?: number;
  readonly elo?: number;
}
export interface Loesungsstand {
  readonly am: number; // Tag
  readonly hilfe: number;
  readonly versuch: number;
}
// fortschritt/$uid
export interface Fortschritt {
  readonly erfolge?: Readonly<Record<string, Verdienst>>;
  readonly reise?: Readonly<Record<string, true>>;
  readonly raetsel?: Readonly<Record<string, Loesungsstand>>;
  readonly lektionen?: Readonly<Record<string, true>>;
  readonly best?: Readonly<Record<string, number>>;
}
