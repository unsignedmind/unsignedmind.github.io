import type { Routenhaken } from '../../router.ts';
import { strategieLager } from './strategie.ts';
import { uebungLager } from './uebung.ts';

export const regelnHaken: Routenhaken = {};
export const trainingHaken: Routenhaken = {};
export const strategieHaken: Routenhaken = {};
// Nach dem Neuladen gibt es keine Aufgabe mehr
export const uebungHaken: Routenhaken = {
  pruefe: () => (uebungLager.lies().lauf ? null : 'regeln'),
  zurueck: () => (uebungLager.lies().lauf?.lektion ? 'regeln' : 'training'),
};
export const lektionHaken: Routenhaken = {
  pruefe: () => (strategieLager.lies().lauf ? null : 'strategie'),
};
