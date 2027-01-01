import type { Routenhaken } from '../../router.ts';
import { einkaufLager } from './armee.ts';
import { fuelleFallsLeer } from './einrichten.ts';

export const einrichtenHaken: Routenhaken = { betrete: fuelleFallsLeer };
// Ohne Einkauf geht es zum Einrichten
export const armeeHaken: Routenhaken = {
  pruefe: () => (einkaufLager.lies().einkauf ? null : 'einrichten'),
};
