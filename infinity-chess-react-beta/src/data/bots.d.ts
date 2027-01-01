export interface Bot {
  readonly elo: number;
  readonly name: string;
  readonly satz: readonly [de: string, en: string];
  readonly bild: string; // SVG-Inhalt auf 48 × 48
}
export const BOTS: readonly Bot[];
export function botVon(o: { sp?: number; elo?: number }): Bot | undefined;
