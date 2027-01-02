import type { Routenhaken } from '../../router.ts';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';

const nurOnline: Routenhaken = { pruefe: () => (istOnlineVerfuegbar() ? null : 'menue') };

export const einladungHaken: Routenhaken = nurOnline;
export const beitretenHaken: Routenhaken = nurOnline;
