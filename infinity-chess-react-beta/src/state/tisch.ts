// Was rund um die laufende Partie gerade gewählt, gezeigt oder gesucht wird. Gilt bis zum Neuladen.
import { baueLager } from './lager.ts';
import type { Auswahl, Bewegung, Blasentext, Konfettistueck, Rat } from './typen.ts';

export interface Tisch extends Auswahl {
  readonly hand: number; // Figurenart, die beim Aufstellen als Nächstes gesetzt wird
  readonly bewegung: Bewegung | null;
  readonly endeZu: boolean; // Overlay zum Partieende weggetippt
  readonly konfetti: readonly Konfettistueck[];
  readonly rat: Rat | null;
  readonly kommentar: Blasentext | null; // Coach zum letzten eigenen Zug
  readonly ratSucht: boolean;
  readonly wendeSucht: boolean; // Coach sucht den entscheidenden Zug
  readonly botDenkt: boolean;
  readonly spruch: string | null;
}

export const KEINE_AUSWAHL: Auswahl = { auswahl: null, blick: null, probe: null };

export const tischLager = baueLager<Tisch>(() => ({
  ...KEINE_AUSWAHL,
  hand: 4,
  bewegung: null,
  endeZu: false,
  konfetti: [],
  rat: null,
  kommentar: null,
  ratSucht: false,
  wendeSucht: false,
  botDenkt: false,
  spruch: null,
}));

export const leereAuswahl = (): void => tischLager.setze({ ...KEINE_AUSWAHL, bewegung: null });
