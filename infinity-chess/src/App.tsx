import { EinstellungenTab } from './features/einstellungen/EinstellungenTab.tsx';
import { ErfolgDialog } from './features/erfolge/ErfolgDialog.tsx';
import { InstallDialog } from './features/installieren/InstallDialog.tsx';
import { MenueTab } from './features/menue/MenueTab.tsx';
import { Optionen } from './features/partie/Optionen.tsx';
import { Rueckfrage } from './features/partie/Rueckfrage.tsx';
import { ProfilTab } from './features/profil/ProfilTab.tsx';
import { RaetselTab } from './features/raetsel/RaetselTab.tsx';
import { ShopTab } from './features/shop/ShopTab.tsx';
import { NeuesDialog } from './features/update/NeuesDialog.tsx';
import { UpdateBanner } from './features/update/UpdateBanner.tsx';
import { useSprache } from './i18n/sprache.ts';
import { SCHIRME } from './routen.tsx';
import { useLager } from './state/hooks.ts';
import { istTab, routeLager } from './state/route.ts';
import { Navigation } from './ui/rahmen/Navigation.tsx';
import { Tabs } from './ui/rahmen/Tabs.tsx';

export function App() {
  useSprache(); // ein Wechsel zeichnet alles darunter neu
  const route = useLager(routeLager, (z) => z.route);
  const Schirm = route && !istTab(route) ? SCHIRME[route] : null;
  return (
    <>
      <Tabs>
        <MenueTab />
        <RaetselTab />
        <ShopTab />
        <ProfilTab />
        <EinstellungenTab />
      </Tabs>
      {Schirm && <Schirm key={route} />}
      <Navigation />
      <Optionen />
      <Rueckfrage />
      <ErfolgDialog />
      <NeuesDialog />
      <InstallDialog />
      <UpdateBanner />
    </>
  );
}
