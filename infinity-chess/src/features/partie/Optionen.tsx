import { botVon } from '../../data/bots.js';
import { L } from '../../i18n/sprache.ts';
import { geheZu, oeffneAnleitung } from '../../router.ts';
import { koordAn, mitCoach, spruecheAn } from '../../state/abfragen.ts';
import { schliesse } from '../../state/dialog.ts';
import { useLager } from '../../state/hooks.ts';
import { partieLager, vorliebenLager } from '../../state/partie.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { Schalter } from '../../ui/Schalter.tsx';
import { Tonschalter } from '../../ui/Tonschalter.tsx';
import { nochmal } from '../einrichten/einrichten.ts';
import { schalte, schalteCoach, schalteSprueche } from './tippen.ts';

const dann = (f: () => void) => () => {
  schliesse('opt');
  f();
};

// Dialog „Optionen“ während der Partie
export function Optionen() {
  const o = useLager(partieLager, (z) => z.partie.o);
  const v = useLager(vorliebenLager, (z) => z.v);
  const coach = mitCoach({ o });
  return (
    <Dialog name="opt" titelId="ot">
      <h2 id="ot">{L('Optionen', 'Options')}</h2>
      <div className="stapel">
        <div className="block" id="coachzeile" hidden={!coach}>
          <Schalter
            id="coach"
            text={L('Besten Zug immer zeigen', 'Always show the best move')}
            an={!!v.coach}
            setze={schalteCoach}
          />
        </div>
        <div className="block" id="warnzeile" hidden={!coach}>
          <Schalter
            id="warn"
            text={L('Bedrohte Figuren markieren', 'Mark threatened pieces')}
            an={!!v.warn}
            setze={(an) => schalte('warn', an)}
          />
        </div>
        <div className="block">
          <Schalter
            id="koord"
            text={L('Koordinaten am Brett', 'Board coordinates')}
            an={koordAn(v)}
            setze={(an) => schalte('koord', an)}
          />
        </div>
        <div className="block">
          <Tonschalter />
        </div>
        <div className="block" id="spruchzeile" hidden={!botVon(o)}>
          <Schalter
            id="sprueche"
            text={L('Sprüche des Gegners', 'Opponent chatter')}
            an={spruecheAn(v)}
            setze={schalteSprueche}
          />
        </div>
        <button type="button" className="knopf" id="oneu" onClick={dann(nochmal)}>
          {L('Neue Partie einrichten', 'Set up a new game')}
        </button>
        <button type="button" className="knopf" id="oregeln" onClick={dann(oeffneAnleitung)}>
          {L('Anleitung', 'How to play')}
        </button>
        <button type="button" className="knopf" id="omenue" onClick={dann(() => geheZu('menue'))}>
          {L('Zum Startmenü', 'Main menu')}
        </button>
        <button type="button" className="knopf haupt" id="ozu" onClick={() => schliesse('opt')}>
          {L('Weiterspielen', 'Continue')}
        </button>
      </div>
    </Dialog>
  );
}
