// Platzhalter, füllt das Paket, dem dieser Ordner gehört
import { L } from '../../i18n/sprache.ts';
import { Tab } from '../../ui/rahmen/Tab.tsx';

export const RaetselTab = () => (
  <Tab route="raetsel">
    <h1 tabIndex={-1}>{L('Rätsel', 'Puzzles')}</h1>
  </Tab>
);
