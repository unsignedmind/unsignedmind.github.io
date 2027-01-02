import type { Routenhaken } from '../../router.ts';
import { beobachteAngebote, verlasseAngebote } from '../lobby/ablauf.ts';

export const menueHaken: Routenhaken = { betrete: beobachteAngebote, verlasse: verlasseAngebote };
