export interface Zweisprachig<T = string> {
  readonly de: T;
  readonly en: T;
}
type Paar = readonly [titel: string, text: string];
type Pfeil = readonly [von: number, nach: number];
export interface Beleg extends Zweisprachig {
  readonly zahl: number;
  readonly schlecht?: boolean;
  readonly notiz?: Zweisprachig;
}
export interface Strategieseite {
  readonly knopf: Zweisprachig;
  readonly b?: string;
  readonly bilanz?: readonly [number, number];
  readonly wahl?: number;
  readonly gut?: readonly Pfeil[];
  readonly schlecht?: readonly Pfeil[];
  readonly antwort?: Pfeil;
  readonly rand?: number;
  readonly gabel?: boolean;
  readonly beleg?: Beleg;
  readonly text: Zweisprachig<Paar>;
}
export interface Strategie {
  readonly id: string;
  readonly bild: readonly [figur: number, seite: 0 | 1];
  readonly uebung: string;
  readonly gruppe?: Zweisprachig;
  readonly de: Paar;
  readonly en: Paar;
  readonly seiten: readonly Strategieseite[];
  readonly beleg?: Beleg;
  readonly satz: Zweisprachig;
}
export const STRATEGIEN: readonly Strategie[];
