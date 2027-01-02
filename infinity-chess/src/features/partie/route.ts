import type { Routenhaken } from '../../router.ts';
import { istBot } from '../../state/abfragen.ts';
import { partieLager, vorliebenLager } from '../../state/partie.ts';
import { tischLager } from '../../state/tisch.ts';
import { holeRat } from './coach.ts';
import { schweig } from './spruch.ts';

export const partieHaken: Routenhaken = {
  pruefe: () => (partieLager.lies().partie.da ? null : 'menue'),
  verlasse: schweig,
  danach() {
    const { rat } = tischLager.lies();
    if (rat && rat.m.from >= 0) tischLager.setze({ auswahl: rat.m.from });
    if (vorliebenLager.lies().v.coach && !istBot(partieLager.lies().partie)) void holeRat();
  },
};
