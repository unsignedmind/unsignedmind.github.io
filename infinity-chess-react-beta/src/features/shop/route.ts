import type { Routenhaken } from '../../router.ts';
import { shopLager, verlasseWare, zeigeAussehen } from './shop.ts';

export const shopHaken: Routenhaken = {};
export const kronenHaken: Routenhaken = {};
export const wareHaken: Routenhaken = {
  // Ohne gewählte Ware geht es zum Shop
  pruefe: () => (shopLager.lies().ware ? null : 'shop'),
  // Der ganze Bildschirm zeigt sich schon im neuen Aussehen
  betrete: zeigeAussehen,
  verlasse: verlasseWare,
};
