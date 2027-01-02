import type { Routenhaken } from '../../router.ts';
import { betreteListe, verlasseListe } from './laden.ts';

export const partienHaken: Routenhaken = { betrete: betreteListe, verlasse: verlasseListe };
