import type { Routenhaken } from '../../router.ts';
import { onlineLager } from '../../state/online.ts';

export const onlinepartieHaken: Routenhaken = {
  pruefe: () => (onlineLager.lies().offen ? null : 'menue'),
};
