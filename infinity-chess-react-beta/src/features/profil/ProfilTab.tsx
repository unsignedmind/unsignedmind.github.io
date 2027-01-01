// Platzhalter, füllt das Paket, dem dieser Ordner gehört
import { L } from '../../i18n/sprache.ts';
import { Tab } from '../../ui/rahmen/Tab.tsx';

export const ProfilTab = () => (
  <Tab route="profil">
    <h1 tabIndex={-1}>{L('Profil', 'Profile')}</h1>
  </Tab>
);
