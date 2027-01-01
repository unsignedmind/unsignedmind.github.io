// Vorgaben für engine.uebung, dazu zeig (Ziel markieren) und weit (herausgezoomt beginnen)
export interface Lektionsschritt {
  readonly art: number;
  readonly zeig?: boolean;
  readonly weit?: boolean;
  readonly wer?: boolean;
  readonly ecke?: boolean;
}
type Paar = readonly [titel: string, text: string];
export interface Lektion {
  readonly id: string;
  readonly art: number;
  readonly schritte: readonly Lektionsschritt[];
  readonly de: Paar;
  readonly en: Paar;
  readonly start: { readonly de: Paar; readonly en: Paar };
}
export const LEKTIONEN: readonly Lektion[];
