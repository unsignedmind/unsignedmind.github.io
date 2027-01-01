import { Fragment } from 'react';
import { STRATEGIEN } from '../../data/strategielektionen.js';
import { L } from '../../i18n/sprache.ts';
import { bestwert, istFertig, lernstand } from '../../stand/lernen.ts';
import { useStand } from '../../state/hooks.ts';
import { Figur } from '../../ui/Figur.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { starteErklaerung, starteStrategietraining, TRAINING } from './strategie.ts';

export function StrategieSchirm() {
  const stand = useStand(lernstand, (w) => w);
  const best = bestwert(TRAINING, stand);
  return (
    <Bildschirm route="strategie">
      <Kopf titel={L('Strategie', 'Strategy')} />
      <p className="leise mittig">
        {L(
          'Gleich starke Bots haben tausende Partien gespielt. Diese Regeln haben den Unterschied gemacht.',
          'Equally strong bots have played thousands of games. These rules made the difference.',
        )}
      </p>
      <div id="strategien">
        {STRATEGIEN.map((l) => {
          const [titel, unterzeile] = L(l.de, l.en);
          const ok = istFertig(l.id, stand);
          return (
            <Fragment key={l.id}>
              {l.gruppe && <h2>{L(l.gruppe.de, l.gruppe.en)}</h2>}
              <button
                type="button"
                className={'zeile2' + (ok ? ' ok' : '')}
                data-strategie={l.id}
                onClick={() => starteErklaerung(l)}
              >
                <Figur t={l.bild[0]} p={l.bild[1]} />
                <span>
                  <b>{titel}</b>
                  <small>{unterzeile}</small>
                </span>
                {ok && <em>{L('geschafft', 'done')}</em>}
              </button>
            </Fragment>
          );
        })}
        <button
          type="button"
          className="karte2 gelb"
          data-strategie=""
          onClick={starteStrategietraining}
        >
          <span>
            <b>{L('Strategie-Training', 'Strategy training')}</b>
            <small>
              {L('Alles gemischt.', 'All mixed.') +
                ' ' +
                (best
                  ? L(`Bestwert: ${best} in Folge`, `Best: ${best} in a row`)
                  : L('Wie lang wird deine Serie?', 'How long can your streak get?'))}
            </small>
          </span>
          <Figur t={4} p={0} />
        </button>
      </div>
    </Bildschirm>
  );
}
