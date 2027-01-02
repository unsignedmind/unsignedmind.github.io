import type { Routenhaken } from '../../router.ts';

let von: 'partie' | 'profil' = 'profil';

export const erfolgeHaken: Routenhaken = {
  betrete(vorher) {
    von = vorher === 'partie' ? 'partie' : 'profil';
  },
  zurueck: () => von,
};
