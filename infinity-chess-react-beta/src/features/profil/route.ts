import type { Routenhaken } from '../../router.ts';

// Platzhalter, füllt das Paket, dem dieser Ordner gehört. Die Namen stehen in routen.tsx.
export const profilHaken: Routenhaken = {};
// Ohne gewähltes Brett geht es zum Profil
export const elokurveHaken: Routenhaken = { pruefe: () => 'profil' };
