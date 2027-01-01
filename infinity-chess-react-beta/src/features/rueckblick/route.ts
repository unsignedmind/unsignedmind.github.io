import type { Routenhaken } from '../../router.ts';

// Platzhalter, füllt das Paket, dem dieser Ordner gehört. Die Namen stehen in routen.tsx.
// Ohne beendete Partie geht es zum Menü
export const rueckblickHaken: Routenhaken = { pruefe: () => 'menue' };
