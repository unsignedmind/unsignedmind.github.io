import type { CSSProperties } from 'react';
import { feldname } from '../../i18n/feldnamen.ts';
import { L, NAME } from '../../i18n/sprache.ts';
import { Figur, figurProps } from '../../ui/Figur.tsx';
import {
  klasse,
  pfeilwege,
  verschiebung,
  WEIT,
  zellen,
  type Lernmarken,
  type Lernstellung,
} from './lernbrett.ts';

const figurText = (x: number) =>
  x
    ? `${NAME[Math.abs(x)]} ${x < 0 ? L('dunkel', 'dark') : L('hell', 'light')}`
    : L('leer', 'empty');

// Brett der Lektionen und des Blicktrainings. Mit demselben key gleitet der Ausschnitt zur nächsten Ansicht, eine neue
// Aufgabe braucht einen neuen. Die Pfeile laufen von vorn, sobald sich pfeilNr ändert.
export function Lernbrett({
  g,
  marken,
  pfeilNr = 0,
  aufTipp,
}: {
  g: Lernstellung;
  marken: Lernmarken;
  pfeilNr?: number;
  aufTipp?(s: number): void;
}) {
  const { n } = g.f;
  const m = n + 2 * WEIT;
  const pfeile = marken.pfeile ?? [];
  const nah = !marken.weit && !marken.rand && !pfeile.length;
  return (
    <div
      className={'welt weit' + (nah ? ' nah' : '')}
      style={{ '--m': m, transform: verschiebung(n, marken) } as CSSProperties}
    >
      {zellen(n).map((z, i) => {
        const x = g.b[z.s];
        const Feld = z.rand ? 'div' : 'button';
        return (
          <Feld
            key={i}
            className={klasse(z, n, marken)}
            onClick={() => aufTipp?.(z.s)}
            {...(z.rand
              ? { 'aria-hidden': true }
              : { type: 'button', 'aria-label': `${feldname(n, z.s)}, ${figurText(x)}` })}
          >
            <div className="in">{x !== 0 && <Figur {...figurProps(x)} />}</div>
          </Feld>
        );
      })}
      <i className="innen" style={{ gridArea: `${WEIT + 1}/${WEIT + 1}/span ${n}/span ${n}` }} />
      <svg className="lernpfeil" viewBox={`0 0 ${m} ${m}`} aria-hidden="true">
        {pfeile.map((p, i) => {
          const { linie, spitze } = pfeilwege(n, p);
          return (
            <g key={`${pfeilNr}-${i}`} className={p.art}>
              <path className="saum" pathLength={1} d={linie} />
              <path className="linie" pathLength={1} d={linie} />
              <path className="spitze" d={spitze} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
