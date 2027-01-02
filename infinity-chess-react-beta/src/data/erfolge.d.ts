import type { Merkmale } from '../engine/index.js';

export interface Partiebild extends Merkmale {
  readonly sieg: boolean;
  readonly art: string;
  readonly n: number;
  readonly elo?: number;
  readonly gewertet: boolean;
  readonly eigene?: number;
  readonly online?: boolean; // gegen einen Menschen, elo ist dann seine Online-Elo
  readonly vorzeitig?: boolean; // durch Aufgabe oder Zeit zu Ende
}
export interface Erfolg {
  readonly id: string;
  readonly gruppe: number;
  readonly de: readonly [name: string, bedingung: string];
  readonly en: readonly [name: string, bedingung: string];
  readonly ab?: number;
  readonly stufen?: Readonly<Record<number, readonly number[]>>;
  readonly dauer?: readonly number[];
  readonly wenn?: (p: Partiebild) => boolean;
}
export const MODUS_IDS: readonly ('klassisch' | 'zufall' | 'armee' | 'blind' | 'sonder')[];
export const REISE_AB: number;
export const GRUPPEN: readonly (readonly [de: string, en: string])[];
export const ERFOLGE: readonly Erfolg[];
export function erfolg(id: string): Erfolg;
export function hatStufen(e: Erfolg): boolean;
export function hoechste(e: Erfolg): number;
export function dauerStufe(e: Erfolg, wert: number): number;
export function auswerten(p: Partiebild): { id: string; stufe: number; ab?: number }[];
export function reiseziel(p: Partiebild): string | null;
