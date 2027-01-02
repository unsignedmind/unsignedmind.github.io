// Einstieg: übernimmt den letzten Spielstand und zeichnet die App. Die Reihenfolge der Schritte zählt.
import './styles/schriften.css';
import './styles/grundlage.css';
import './styles/bausteine.css';
import './styles/tabs.css';
import './styles/menue.css';
import './styles/profil.css';
import './styles/erfolge.css';
import './styles/einstellungen.css';
import './styles/einrichten.css';
import './styles/armee.css';
import './styles/spielfeld.css';
import './styles/brett.css';
import './styles/overlay.css';
import './styles/rueckblick.css';
import './styles/raetsel.css';
import './styles/archiv.css';
import './styles/anleitung.css';
import './styles/lernen.css';
import './styles/dialog.css';
import './styles/installieren.css';
import './styles/update.css';
import './styles/shop.css';
import './styles/anmeldung.css';
import './styles/lobby.css';
import './styles/onlinepartie.css';
import './styles/react.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { starteAnmeldung } from './features/anmeldung/ablauf.ts';
import { starteInstallieren } from './features/installieren/installieren.ts';
import { uebernimmEinladungslink } from './features/lobby/ablauf.ts';
import { starteOnlinepartien } from './features/onlinepartie/ablauf.ts';
import { weiter } from './features/partie/ablauf.ts';
import { zeigeAussehen } from './features/shop/shop.ts';
import { zeigeNeuigkeiten } from './features/update/neuigkeiten.ts';
import { starteUpdate } from './features/update/update.ts';
import { sprache } from './i18n/sprache.ts';
import { starteAbgleich } from './online/abgleich.ts';
import { starteRechner } from './rechner/rechner.ts';
import { geheZu, starteRouter } from './router.ts';
import { HAKEN } from './routen.tsx';
import { konto } from './stand/konto.ts';
import { holeErfolgeNach, ladeSpielstand, ladeStaende } from './stand/start.ts';
import { partieLager } from './state/partie.ts';
import { hoereAufAndereTabs } from './state/speicher.ts';
import { wendeAussehenAn } from './ui/aussehen.ts';
import { Fehlergrenze } from './ui/Fehlergrenze.tsx';
import { starteTon } from './ui/ton.ts';

const wurzel = createRoot(document.getElementById('wurzel')!);

function starte() {
  ladeStaende();
  document.documentElement.lang = sprache();
  wendeAussehenAn(); // vor dem ersten Zeichnen, damit die Seite gleich in den gewählten Farben erscheint
  konto.abonniere(zeigeAussehen); // ein anderer Tab kann etwas einstellen
  holeErfolgeNach();
  ladeSpielstand();
  starteRouter(HAKEN);
  geheZu(uebernimmEinladungslink() ? 'beitreten' : location.hash.slice(1) || 'menue', true);
  zeigeNeuigkeiten(); // vor weiter(), damit eine Partie mit Zeitlimit wartet
  if (partieLager.lies().partie.da) weiter();
  wurzel.render(
    <StrictMode>
      <Fehlergrenze>
        <App />
      </Fehlergrenze>
    </StrictMode>,
  );
  starteRechner();
  starteTon();
  starteInstallieren();
  starteUpdate();
  hoereAufAndereTabs();
  // Zuletzt und ohne darauf zu warten. Firebase lädt nur, wer sich auf diesem Gerät angemeldet hat.
  starteAnmeldung();
  starteAbgleich();
  starteOnlinepartien();
}

// Nur beim Entwickeln: Spielfeld in vielen Zuständen ohne laufende Partie
if (import.meta.env.DEV && new URLSearchParams(location.search).has('feldprobe'))
  void import('./feldprobe.tsx').then(({ Feldprobe }) => {
    ladeStaende();
    wendeAussehenAn();
    wurzel.render(
      <StrictMode>
        <Feldprobe />
      </StrictMode>,
    );
  });
else starte();
