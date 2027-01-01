import type { Routenhaken } from '../../router.ts';
import { partieLager } from '../../state/partie.ts';

// Platzhalter, füllt das Paket, dem dieser Ordner gehört. Die Namen stehen in routen.tsx.
export const partieHaken: Routenhaken = {
  pruefe: () => (partieLager.lies().partie.da ? null : 'menue'),
};
