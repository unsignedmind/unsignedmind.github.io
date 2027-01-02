export const ERSTER_SIEG: number;
export const JE_RAETSEL: number;
export const RAETSEL_AM_TAG: number;
export const VOLLE_SIEGE: number;
export type Ergebnis = 's' | 'r' | 'n';
export interface Lohn {
  readonly ausgang: 's' | 'r';
  readonly elo: number;
  readonly grund: number;
  readonly wertung: number;
  readonly halb: 'remis' | 'coach' | 'viele' | null;
  readonly abzug: number;
  readonly erster: number;
  readonly summe: number;
}
export function grundwert(elo: number): number;
export function startguthaben(siege: number): number;
export function lohn(o: {
  ausgang: Ergebnis;
  elo: number;
  gewertet?: boolean;
  coach?: boolean;
  siege: number;
}): Lohn | null;
