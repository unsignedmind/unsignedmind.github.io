import type { Routenhaken } from '../../router.ts';
import { onlineLager } from '../../state/online.ts';
import { verlasseOnlinepartie } from './ablauf.ts';

export const onlinepartieHaken: Routenhaken = {
  pruefe: () => (onlineLager.lies().offen ? null : 'menue'),
  verlasse: verlasseOnlinepartie,
};
