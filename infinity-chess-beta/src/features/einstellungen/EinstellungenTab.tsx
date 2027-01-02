import { L, useSprache, type Sprache } from '../../i18n/sprache.ts';
import { FASSUNG, version } from '../../lib/fassung.ts';
import { Tab } from '../../ui/rahmen/Tab.tsx';
import { Tonschalter } from '../../ui/Tonschalter.tsx';
import { Kontobereich } from '../anmeldung/Kontobereich.tsx';
import { zeigeAlleNeuigkeiten } from '../update/neuigkeiten.ts';
import { UpdateSuche } from '../update/UpdateSuche.tsx';
import { waehleSprache } from './sprache.ts';

const SPRACHEN: readonly (readonly [Sprache, string])[] = [
  ['de', 'Deutsch'],
  ['en', 'English'],
];

export function EinstellungenTab() {
  const sprache = useSprache();
  return (
    <Tab route="einstellungen">
      <h1 tabIndex={-1}>{L('Optionen', 'Options')}</h1>
      <Kontobereich />
      <h2>{L('Sprache', 'Language')}</h2>
      <div id="lang" role="group" aria-label="Sprache / Language">
        {SPRACHEN.map(([kuerzel, name]) => (
          <button
            key={kuerzel}
            type="button"
            data-lang={kuerzel}
            lang={kuerzel}
            aria-pressed={kuerzel === sprache}
            onClick={() => waehleSprache(kuerzel)}
          >
            {name}
          </button>
        ))}
      </div>
      <h2>{L('Ton', 'Sound')}</h2>
      <div className="block">
        <Tonschalter
          text={L('Klänge', 'Sounds')}
          klein={L('Züge, Partieende, Rätsel und Uhr', 'Moves, end of the game, puzzles and clock')}
        />
      </div>
      <h2>Version</h2>
      <div className="block" id="upd">
        <span id="version">{`${FASSUNG.standText} ${version()}`}</span>
        <UpdateSuche />
        <button type="button" className="knopf" id="wasneu" onClick={zeigeAlleNeuigkeiten}>
          {L('Was ist neu?', "What's new?")}
        </button>
      </div>
    </Tab>
  );
}
