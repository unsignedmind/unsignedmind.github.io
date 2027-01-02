import { useLager } from '../../state/hooks.ts';
import type { Onlinepartie } from '../../state/online.ts';
import { KNAPP } from '../partie/uhr.ts';
import { zeitLager } from './tisch.ts';

// Zeit für den Zug, nach der Uhr des Servers. Steht sie, zeigt sie die volle Zeit.
export function Zuguhr({ p: { netz, uhrEnde } }: { p: Onlinepartie }) {
  const voll = netz.kopf.zeit * 1000;
  // Nach dem Aufstellen gibt es etwas dazu, angezeigt wird höchstens die volle Zeit
  const ms = useLager(zeitLager, (z) =>
    uhrEnde === null || !z.jetzt ? voll : Math.min(voll, Math.max(0, uhrEnde - z.jetzt)),
  );
  return (
    <div id="uhr" className={uhrEnde !== null && ms <= KNAPP ? 'knapp' : ''}>
      <i>
        <b style={{ width: (ms / voll) * 100 + '%' }} />
      </i>
      <span>{`${Math.ceil(ms / 1000)} s`}</span>
    </div>
  );
}
