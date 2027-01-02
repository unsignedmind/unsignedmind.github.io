// Bildschirm „Lernen“: Lektionen, Blicktraining, Strategie und die Kapitel zum Nachlesen
import { LEKTIONEN } from '../../data/lektionen.js';
import { L } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { istFertig, lernstand } from '../../stand/lernen.ts';
import { useStand } from '../../state/hooks.ts';
import { Figur } from '../../ui/Figur.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Kapitel } from '../anleitung/Kapitel.tsx';
import { Kachel } from './Kachel.tsx';
import { starteLektion } from './uebung.ts';

export function RegelnSchirm() {
  const stand = useStand(lernstand, (w) => w);
  return (
    <Bildschirm route="regeln">
      <Kopf titel={L('Lernen', 'Learn')} />
      <h2>{L('Zum Mitmachen', 'Try it out')}</h2>
      <div className="kacheln" id="lektionen">
        {LEKTIONEN.map((l) => {
          const [titel, unterzeile] = L(l.de, l.en);
          return (
            <Kachel
              key={l.id}
              data-lektion={l.id}
              // „Gefahr“ hat keine eigene Figur und bekommt eine des Gegners
              bild={l.art ? <Figur t={l.art} p={0} /> : <Figur t={4} p={1} />}
              titel={titel}
              unterzeile={unterzeile}
              fertig={istFertig(l.id, stand)}
              aufTipp={() => starteLektion(l)}
            />
          );
        })}
      </div>
      <button
        type="button"
        className="karte2 gelb"
        id="zumtraining"
        onClick={() => geheZu('training')}
      >
        <span>
          <b>{L('Blicktraining', 'Edge training')}</b>
          <small>
            {L(
              'Immer neue Stellungen. Wie lang wird deine Serie?',
              'Always new positions. How long can your streak get?',
            )}
          </small>
        </span>
        <span id="trainingsbild">
          <Figur t={2} p={0} />
        </span>
      </button>
      <h2>{L('Besser spielen', 'Play better')}</h2>
      <button
        type="button"
        className="karte2 rosa"
        id="zurstrategie"
        onClick={() => geheZu('strategie')}
      >
        <span>
          <b>{L('Strategie', 'Strategy')}</b>
          <small>
            {L(
              'Acht Regeln, mit denen du öfter gewinnst',
              'Eight rules that help you win more often',
            )}
          </small>
        </span>
        <span className="paar2" id="strategiebild">
          <Figur t={1} p={0} />
          <Figur t={5} p={0} />
        </span>
      </button>
      <h2>{L('Zum Nachlesen', 'Read up')}</h2>
      <Kapitel />
    </Bildschirm>
  );
}
