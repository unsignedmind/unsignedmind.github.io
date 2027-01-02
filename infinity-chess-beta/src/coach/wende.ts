import * as engine from '../engine/index.js';
import type { Gilt } from '../lib/lauf.ts';
import { rechne } from '../rechner/rechner.ts';
import type { Stellung, Zug } from '../state/typen.ts';
import { chance } from './chance.ts';

// Steht fest, dass die Seite am Zug bei gutem Spiel des Gegners verliert?
export const istVerloren = (w: number): boolean => w < -engine.WIN + 200;

// Ab dieser Gewinnchance gilt eine Stellung als noch offen
const OFFEN = 0.25;

// Sucht rückwärts den eigenen Zug, vor dem die Partie zuletzt offen war. g ist jeweils die Stellung davor.
// Liefert seinen Platz in der Liste, -1 wenn die Partie schon davor schlecht stand, null nach einem Abbruch.
// Wird abgelehnt, wenn der Rechner ausfällt.
export async function findeWende(
  zuege: readonly { g: Stellung; m?: Zug }[],
  gilt: Gilt,
): Promise<number | null> {
  for (let i = zuege.length - 1; i >= 0; i--) {
    const x = await rechne('beste', zuege[i].g, 1, null, 600);
    if (!gilt()) return null;
    if (chance(x.liste[0].w) >= OFFEN) return i;
  }
  return -1;
}
