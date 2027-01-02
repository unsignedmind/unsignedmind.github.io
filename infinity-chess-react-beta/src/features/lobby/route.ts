import type { Routenhaken } from '../../router.ts';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { onlineLager } from '../../state/online.ts';
import {
  beobachteEinladung,
  sucheEinladung,
  verlasseBeitritt,
  verlasseEinladung,
} from './ablauf.ts';

export const einladungHaken: Routenhaken = {
  pruefe: () => (onlineLager.lies().offen ? null : 'menue'),
  betrete: beobachteEinladung,
  verlasse: verlasseEinladung,
};
export const beitretenHaken: Routenhaken = {
  pruefe: () => (istOnlineVerfuegbar() ? null : 'menue'),
  betrete: () => void sucheEinladung(),
  verlasse: verlasseBeitritt,
};
