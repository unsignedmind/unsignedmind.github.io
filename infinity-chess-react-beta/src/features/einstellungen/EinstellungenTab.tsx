// Platzhalter, füllt das Paket, dem dieser Ordner gehört
import { L } from '../../i18n/sprache.ts';
import { Tab } from '../../ui/rahmen/Tab.tsx';

export const EinstellungenTab = () => (
  <Tab route="einstellungen">
    <h1 tabIndex={-1}>{L('Optionen', 'Options')}</h1>
  </Tab>
);
