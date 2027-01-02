export interface Neuigkeit {
  readonly nr: number;
  readonly de: readonly [titel: string, text: string];
  readonly en: readonly [titel: string, text: string];
}
export const NEUIGKEITEN: readonly Neuigkeit[];
export const NEUESTE: number;
export function neuSeit(gesehen: number, liste?: readonly Neuigkeit[]): Neuigkeit[];
