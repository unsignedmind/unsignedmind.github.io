import type { Routenhaken } from '../../router.ts';

// Platzhalter, füllt das Paket, dem dieser Ordner gehört. Die Namen stehen in routen.tsx.
export const einrichtenHaken: Routenhaken = {};
// Ohne Einkauf geht es zum Einrichten
export const armeeHaken: Routenhaken = { pruefe: () => 'einrichten' };
