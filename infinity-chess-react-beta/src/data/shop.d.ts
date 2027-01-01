export type Warenart = 'brett' | 'figuren' | 'app';
export type Farben = Readonly<Record<string, string>>; // CSS-Variablen aus styles/grundlage.css, ohne --
export interface Ware {
  readonly art: Warenart;
  readonly id: string;
  readonly preis: number;
  readonly de: string;
  readonly en: string;
  readonly farben?: Farben; // fehlt bei Figuren
  readonly hell?: boolean;
}
export const WAREN: readonly Ware[];
export const ARTEN: readonly Warenart[];
export const DABEI: Readonly<Record<Warenart, string>>;
export function schluessel(w: Pick<Ware, 'art' | 'id'>): string;
export function findeWare(art: Warenart, id: string): Ware | undefined;
