import { baueLager } from './lager.ts';
import type { Bewegung, Rueckblick } from './typen.ts';

export interface Rueckblicktisch {
  readonly r: Rueckblick | null;
  readonly bewegung: Bewegung | null;
}

export const rueckblickLager = baueLager<Rueckblicktisch>(() => ({ r: null, bewegung: null }));

// Ohne offenen Rückblick geschieht nichts
export const setzeRueckblick = (aenderung: Partial<Rueckblick>): void =>
  rueckblickLager.setze(({ r }) => (r ? { r: { ...r, ...aenderung } } : {}));
