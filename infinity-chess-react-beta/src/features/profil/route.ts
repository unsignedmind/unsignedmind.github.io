import type { Routenhaken } from '../../router.ts';
import { betreteListe, verlasseListe } from '../archiv/laden.ts';
import { elowahlLager } from './elo.ts';

export const profilHaken: Routenhaken = { betrete: betreteListe, verlasse: verlasseListe };
// Nach dem Neuladen ist die Auswahl weg, dann geht es zum Profil
export const elokurveHaken: Routenhaken = {
  pruefe: () => (elowahlLager.lies().kurve ? null : 'profil'),
};
