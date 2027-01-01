// Das offene Tagesrätsel. Auswahl und Bewegung sind seine eigenen, damit der Bot der Partie sie nicht stört.
import { baueLager } from './lager.ts';
import type { Auswahl, Bewegung, Raetsel } from './typen.ts';

export interface Raetseltisch {
  readonly r: Raetsel | null;
  readonly wahl: Pick<Auswahl, 'auswahl' | 'blick'>;
  readonly bewegung: Bewegung | null;
}

export const KEINE_WAHL = { auswahl: null, blick: null } as const;

export const raetselLager = baueLager<Raetseltisch>(() => ({
  r: null,
  wahl: KEINE_WAHL,
  bewegung: null,
}));

// Ohne offenes Rätsel geschieht nichts
export const setzeRaetsel = (aenderung: Partial<Raetsel>): void =>
  raetselLager.setze(({ r }) => (r ? { r: { ...r, ...aenderung } } : {}));
