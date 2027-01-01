// Platzhalter, füllt das Paket, dem dieser Ordner gehört
import { L } from '../../i18n/sprache.ts';
import { Tab } from '../../ui/rahmen/Tab.tsx';

export const ShopTab = () => (
  <Tab route="shop">
    <h1 tabIndex={-1}>{L('Shop', 'Shop')}</h1>
  </Tab>
);
