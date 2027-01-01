import type { Routenhaken } from '../../router.ts';

// Platzhalter, füllt das Paket, dem dieser Ordner gehört. Die Namen stehen in routen.tsx.
export const shopHaken: Routenhaken = {};
export const kronenHaken: Routenhaken = {};
// Ohne gewählte Ware geht es zum Shop
export const wareHaken: Routenhaken = { pruefe: () => 'shop' };
