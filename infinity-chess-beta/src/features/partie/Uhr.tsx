import type { CSSProperties } from 'react';
import { useLager } from '../../state/hooks.ts';
import { uhrLager } from '../../state/uhr.ts';
import type { Meldung } from '../../ui/feld/typen.ts';
import { KNAPP, VORMS } from './uhr.ts';

// Zeitlimit je Zug. Steht die Uhr, zeigt sie die volle Zeit.
export function Uhr({ zeit }: { zeit: number }) {
  const ms = useLager(uhrLager, (z) => (z.laeuft ? Math.max(0, z.restMs) : zeit * 1000));
  const knapp = useLager(uhrLager, (z) => z.laeuft && z.restMs <= KNAPP);
  return (
    <div id="uhr" className={knapp ? 'knapp' : ''}>
      <i>
        <b style={{ width: ms / zeit / 10 + '%' }} />
      </i>
      <span>{`${Math.ceil(ms / 1000)} s`}</span>
    </div>
  );
}

// Die 5 Sekunden vor dem ersten Zug. Bleibt eingehängt, damit Screenreader den Text melden.
export function Vorlauf({ text }: { text: Meldung | null }) {
  const ms = useLager(uhrLager, (z) => z.vorMs ?? 0);
  return (
    <div id="vorb" hidden={!text}>
      <i aria-hidden="true" style={{ '--p': (ms / VORMS) * 100 + '%' } as CSSProperties}>
        {Math.ceil(ms / 1000)}
      </i>
      <div role="status">
        <b>{text?.[0]}</b>
        <span>{text?.[1]}</span>
      </div>
    </div>
  );
}
