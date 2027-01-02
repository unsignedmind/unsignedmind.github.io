// Zeitlimit und Vorlauf. Nur die Anzeigen selbst abonnieren die Millisekunden.
import { baueLager } from './lager.ts';

export interface Uhr {
  readonly laeuft: boolean;
  readonly restMs: number;
  readonly vorMs: number | null; // Rest der 5 Sekunden vor dem ersten Zug, sonst null
}

export const uhrLager = baueLager<Uhr>(() => ({ laeuft: false, restMs: 0, vorMs: null }));
