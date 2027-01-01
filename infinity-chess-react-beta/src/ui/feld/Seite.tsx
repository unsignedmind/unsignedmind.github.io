import * as engine from '../../engine/index.js';
import { L, NAME } from '../../i18n/sprache.ts';
import { Figur } from '../Figur.tsx';
import { Gesicht } from '../Gesicht.tsx';
import type { SeiteProps } from './typen.ts';

const SCHWERE_ZUERST = [5, 4, 3, 2, 1];

export function Seite({
  q,
  g,
  name,
  dran,
  an = false,
  hand,
  aufHand,
  weg = [],
  gesichtVon,
  versteckt = false,
}: SeiteProps) {
  const n = engine.zahl(g, q);
  const stelltAuf = engine.rest(g.hand[q]) > 0;
  return (
    <div className={'seite' + (dran ? ' dran' : '')} id={'s' + q}>
      {gesichtVon && <Gesicht o={gesichtVon} />}
      <b>
        {name}
        <small>
          {stelltAuf
            ? L('stellt auf', 'setting up')
            : versteckt
              ? L('steht bereit', 'ready')
              : n + (n === 1 ? L(' Figur', ' piece') : L(' Figuren', ' pieces'))}
        </small>
      </b>
      <div className={'hand' + (weg.length > 7 ? ' eng' : '')}>
        {stelltAuf
          ? SCHWERE_ZUERST.filter((t) => g.hand[q][t]).map((t) => {
              const m = g.hand[q][t];
              const bild = (
                <>
                  <Figur t={t} p={q} />
                  {m > 1 && <em>{m}</em>}
                </>
              );
              return an ? (
                <button
                  key={t}
                  type="button"
                  data-t={t}
                  aria-label={L(`${NAME[t]} setzen, noch ${m}`, `Place ${NAME[t]}, ${m} left`)}
                  aria-pressed={t === hand}
                  onClick={() => aufHand?.(t)}
                >
                  {bild}
                </button>
              ) : (
                <span key={t}>{bild}</span>
              );
            })
          : weg.map((t, i) => (
              <span key={i} className="weg">
                <Figur t={t} p={q} />
              </span>
            ))}
      </div>
    </div>
  );
}
