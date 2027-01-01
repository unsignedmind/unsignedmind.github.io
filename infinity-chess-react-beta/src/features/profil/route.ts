import type { Routenhaken } from '../../router.ts';
import { elowahlLager } from './elo.ts';

export const profilHaken: Routenhaken = {};
// Nach dem Neuladen ist die Auswahl weg, dann geht es zum Profil
export const elokurveHaken: Routenhaken = {
  pruefe: () => (elowahlLager.lies().kurve ? null : 'profil'),
};
