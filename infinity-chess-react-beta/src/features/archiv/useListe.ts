import { useMemo } from 'react';
import { archiv } from '../../stand/archiv.ts';
import { useLager, useStand } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { blicke, kontoVon, listenLager } from './laden.ts';
import type { Ansicht, Filter } from './liste.ts';

// Alles, was unter dem Filter schon da ist
export function useListe(filter: Filter): Ansicht {
  const stand = useLager(listenLager, (z) => z);
  const uid = useLager(anmeldungLager, kontoVon);
  const partien = useStand(archiv, (l) => l);
  return useMemo(() => blicke(stand, uid, partien, filter), [stand, uid, partien, filter]);
}
