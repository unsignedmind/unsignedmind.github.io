// Platzhalter, füllt das Paket, dem dieser Ordner gehört
import { FASSUNG } from '../../lib/fassung.ts';
import { Tab } from '../../ui/rahmen/Tab.tsx';

export const MenueTab = () => (
  <Tab route="menue">
    <h1 tabIndex={-1}>{FASSUNG.name}</h1>
  </Tab>
);
