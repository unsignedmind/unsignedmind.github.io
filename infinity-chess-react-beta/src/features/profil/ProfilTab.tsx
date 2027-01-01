import { L } from '../../i18n/sprache.ts';
import { geheUeberLink } from '../../router.ts';
import { archiv } from '../../stand/archiv.ts';
import { statistik, type Zaehler } from '../../stand/statistik.ts';
import { useStand } from '../../state/hooks.ts';
import { Tab } from '../../ui/rahmen/Tab.tsx';
import { Zahlen } from '../../ui/Zahlen.tsx';
import { Partienliste } from '../archiv/PartieKarte.tsx';
import { Vitrine } from '../erfolge/Vitrine.tsx';
import { EloBrett } from './EloBrett.tsx';

const LETZTE = 5; // so viele Partien stehen direkt im Profil
const STUFEN = ['elo', '0', '1', '2', '3'] as const;

// Bereich „Profil“: Kennzahlen, Erfolge, Elo und die letzten Partien
export function ProfilTab() {
  const zahlen = useStand(statistik, (w) => w);
  const partien = useStand(archiv, (l) => l);
  const summe = (k: keyof Zaehler) => STUFEN.reduce((a, i) => a + (zahlen[i]?.[k] ?? 0), 0);
  return (
    <Tab route="profil">
      <h1 tabIndex={-1}>{L('Profil', 'Profile')}</h1>
      <dl className="zahlen" id="szahl">
        <Zahlen
          werte={[
            [L('Partien', 'Games'), summe('s') + summe('n') + summe('r')],
            [L('Siege', 'Wins'), summe('s')],
            [L('Beste Serie', 'Best streak'), zahlen.best ?? 0],
          ]}
        />
      </dl>
      <Vitrine />
      <EloBrett />
      <div className="reihe">
        <h2>{L('Verlauf', 'History')}</h2>
        <button
          type="button"
          className="mehrlink"
          data-geh="partien"
          id="alle"
          hidden={partien.length <= LETZTE}
          onClick={() => geheUeberLink('partien')}
        >
          {L(`Alle ${partien.length} ansehen`, `View all ${partien.length}`)}
        </button>
      </div>
      <div id="letzte">
        <Partienliste partien={partien.slice(0, LETZTE)} />
      </div>
      <p className="leise">
        {L(
          'Oben zählen alle Partien gegen den Bot, bei der Elo nur gewertete. Alles liegt auf diesem Gerät.',
          'The totals count all games against the bot, Elo only rated ones. Everything is stored on this device.',
        )}
      </p>
    </Tab>
  );
}
