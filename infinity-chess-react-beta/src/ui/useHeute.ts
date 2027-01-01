import { useSyncExternalStore } from 'react';
import { beiNeuemTag, heute } from '../lib/zeit.ts';

// Der heutige Tag, zeichnet um Mitternacht oder beim Aufwecken neu
export const useHeute = (): number => useSyncExternalStore(beiNeuemTag, heute);
