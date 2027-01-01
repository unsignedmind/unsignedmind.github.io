// Typen der öffentlichen Schnittstelle. Die Spiellogik selbst bleibt JavaScript.
// Alles ist readonly: Nur state/stellung.ts führt Züge aus, und zwar auf einer Kopie.

export type Seite = 0 | 1;
// Anzahl je Figurenart, Stelle 0 ist ein Platzhalter
export type Hand = readonly number[];

// Brett: n Größe, l Löcher, p Portalpaar, k Schlüssel
export interface Feld {
  readonly n: number;
  readonly l: readonly number[];
  readonly p: readonly number[];
  readonly k: string;
}

// Hell positiv, Dunkel negativ; turn ist am Zug, start zieht zuerst, max Figuren am Anfang, quiet Halbzüge ohne Schlagen,
// auf Seite, die aufgegeben hat, -1 nach vereinbartem Remis
export interface Stellung {
  readonly f: Feld;
  readonly b: readonly number[];
  readonly turn: Seite;
  readonly start: Seite;
  readonly hand: readonly [Hand, Hand];
  readonly max: readonly number[];
  readonly quiet: number;
  readonly blind: boolean;
  readonly auf?: Seite | -1;
}

// from -1 heißt aufstellen, -2 aussetzen; t Art, w Bewertung, d Suchtiefe
export interface Zug {
  readonly from: number;
  readonly to: number;
  readonly t: number;
  readonly w?: number;
  readonly d?: number;
}
export type BewerteterZug = Zug & { readonly w: number };

export interface Ausgang {
  readonly sieger: -1 | 0 | 1;
  readonly grund: 'einigung' | 'aufgabe' | 'figuren' | 'ruhe';
}
export type Schritt = readonly [zeilen: number, spalten: number];

export const QUIET: number;
export const WIN: number;
export const SATZ: Readonly<Record<number, Hand>>;
export const PREIS: readonly number[];
export const BUDGET: Readonly<Record<number, number>>;
export const MAXFIG: Readonly<Record<number, number>>;
export const KOMP: Readonly<Record<string, Readonly<Record<number, number>>>>;
export const STAERKE: {
  readonly anfaenger: number;
  readonly leicht: number;
  readonly mittel: number;
  readonly voll: number;
};
export const RUHE_FUER_REMIS: number;

export function feld(n: number, l?: readonly number[], p?: readonly number[]): Feld;
export function neu(o: {
  n?: number;
  modus?: string;
  start?: Seite;
  hand?: readonly Hand[];
  f?: Feld;
}): Stellung;
export function kopie(g: Stellung): Stellung;
export function stellung(f: Feld, b: readonly number[], start?: Seite): Stellung;
export function ende(g: Stellung): Ausgang | null;
export function setzen(g: Stellung): boolean;
export function zahl(g: Stellung, p: Seite): number;
export function rest(hand: Hand): number;
export function leereHaende(): [number[], number[]];
export function liesFiguren(text: string): number[];

// Verändern g an Ort und Stelle. ESLint erlaubt sie nur in state/stellung.ts, stand/archiv.ts und features/lernen/.
export function mach(g: Stellung, m: Zug): void;
export function gibAuf(g: Stellung, p: Seite): void;
export function einigeRemis(g: Stellung): void;

export function zuege(g: Stellung, nurSchlag?: boolean): Zug[];
export function ziele(g: Stellung, s: number, cb: (z: number) => void): void;
export function vor(g: Stellung, s: number): number;

export function bot(g: Stellung, staerke: number, ms?: number): Zug;
export function verdeckt(g: Stellung, staerke: number): Zug[];

export interface Analyse {
  readonly liste: readonly BewerteterZug[];
  readonly ges: number | null; // Wert des gespielten Zugs, null ohne
  readonly d: number;
}
export function beste(
  g: Stellung,
  k: number,
  m: Pick<Zug, 'from' | 'to'> | null,
  ms: number,
): Analyse;

export interface Vergleich {
  readonly m: Zug;
  readonly w?: number;
  readonly ges?: number;
  readonly antwort: Zug | null;
}
export interface Ratschlag {
  readonly m: Zug;
  readonly statt: Vergleich | null;
}
// n: eigene Züge, die im Rätsel noch bleiben, sonst 0. Nur im Rätsel kann es null sein.
export function rate(g: Stellung, n: number, ms?: number): Ratschlag | null;

export interface Urteil {
  readonly best: BewerteterZug;
  readonly bester: boolean;
  readonly w: number;
  readonly ges: number | null;
  readonly antwort: Zug | null;
}
export function beurteile(g: Stellung, m: Zug, ms?: number): Urteil;
export function remisAntwort(g: Stellung, ms: number): 'ja' | 'frueh' | 'besser';

export interface Folgen {
  readonly opfer: number;
  readonly dame: boolean;
  readonly flucht: boolean;
  readonly ziele: readonly number[];
  readonly deckt: number;
  readonly sicher: boolean;
  readonly gedeckt: boolean;
  readonly bleibtDran: boolean;
}
export function folgen(g: Stellung, m: Zug): Folgen;

export function armee(n: number, budget: number, staerke: number): number[];
export function weglauf(
  g: Pick<Stellung, 'f' | 'b'>,
  m: Zug,
):
  | readonly [zeilen: number, spalten: number]
  | readonly [zeilen: number, spalten: number, schritte: number]
  | null;
export function wege(g: Pick<Stellung, 'f' | 'b'>, s: number): [number, number][];
export function loesungen(g: Stellung, n: number): Zug[];
export function raetselantwort(g: Stellung, n: number): { m: Zug; ok: boolean };

export type Rand = 'o' | 'u' | 'l' | 'r';
export interface Uebung {
  readonly g: Pick<Stellung, 'f' | 'b'>;
  readonly wer: boolean;
  readonly von: number;
  readonly nach: number;
  readonly weg: Schritt;
  readonly loesung: number;
}
export function gabel(g: Stellung, m: Zug): number[] | null;
export function raender(n: number, s: number, weg: readonly number[]): Rand[];
export function uebung(o?: { n?: number; art?: number; wer?: boolean; ecke?: boolean }): Uebung;
export function versperrt(g: Pick<Stellung, 'f' | 'b'>, s: number, z: number): number | null;

export interface Merkmale {
  readonly zuege: number;
  readonly rand: number;
  readonly ecke: boolean;
  readonly springer: boolean;
  readonly portal: boolean;
  readonly damen: number;
  readonly nurBauern: boolean;
  readonly bauernzuege: boolean;
  readonly rueckstand: number;
  readonly verluste: number;
  readonly figuren: number;
}
export function merkmale(
  stellungen: readonly { g: Stellung; letzt: Pick<Zug, 'from' | 'to' | 't'> | null }[],
): Merkmale;
