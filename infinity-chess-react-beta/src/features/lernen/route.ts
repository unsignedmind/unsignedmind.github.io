import type { Routenhaken } from '../../router.ts';

// Platzhalter, füllt das Paket, dem dieser Ordner gehört. Die Namen stehen in routen.tsx.
export const regelnHaken: Routenhaken = {};
export const trainingHaken: Routenhaken = {};
export const strategieHaken: Routenhaken = {};
// Nach dem Neuladen gibt es keine Aufgabe mehr
export const uebungHaken: Routenhaken = { pruefe: () => 'regeln' };
// Nach dem Neuladen gibt es keine Aufgabe mehr
export const lektionHaken: Routenhaken = { pruefe: () => 'strategie' };
