import * as engine from './engine/index.js';
import { wandleAltenStand } from './state/altbestand.js';
import { lies, SCHLUESSEL } from './state/speicher.js';
import { sichern, state } from './state/zustand.js';
import { initAktionsleiste } from './ui/aktionsleiste.js';
import { initDialoge } from './ui/dialog.js';
import { geheZu, initRouter } from './router.js';
import { initAnleitung } from './features/anleitung/anleitung.js';
import { initArchiv } from './features/archiv/archiv.js';
import { archiviere } from './features/archiv/daten.js';
import { initArmee } from './features/einrichten/armee.js';
import { initEinrichten } from './features/einrichten/einrichten.js';
import { initErfolge } from './features/erfolge/erfolge.js';
import { initInstallieren } from './features/installieren/popup.js';
import { initLernen } from './features/lernen/lernen.js';
import { initStrategie } from './features/lernen/strategie.js';
import { initUebung } from './features/lernen/uebung.js';
import { initMenue } from './features/menue/menue.js';
import { weiter } from './features/partie/ablauf.js';
import { initOptionen } from './features/partie/optionen.js';
import { initRueckfrage } from './features/partie/rueckfrage.js';
import { initPartie } from './features/partie/steuerung.js';
import { initKalender } from './features/raetsel/kalender.js';
import { initRaetsel } from './features/raetsel/steuerung.js';
import { initRueckblick } from './features/rueckblick/steuerung.js';
import { initShop } from './features/shop/shop.js';
import { initTonschalter } from './features/ton/schalter.js';
import { initSprachwahl } from './features/sprachwahl/sprachwahl.js';
import { initProfil } from './features/profil/profil.js';
import { initNeuigkeiten, zeigeNeuigkeiten } from './features/update/neuigkeiten.js';
import { initUpdate } from './features/update/update.js';

// Einstieg: verbindet die Funktionsbereiche mit der Seite und übernimmt den letzten Spielstand
initShop(); // zuerst, damit die Seite gleich in den gewählten Farben erscheint
initRouter();
initDialoge();
initAktionsleiste();
initPartie();
initOptionen();
initRueckfrage();
initEinrichten();
initArmee();
initRueckblick();
initArchiv();
initRaetsel();
initKalender();
initErfolge(); // schreibt früher Geschafftes gut, bevor das Profil es zeigt
initProfil();
initMenue();
initInstallieren();
initAnleitung();
initLernen();
initUebung();
initStrategie();
initSprachwahl();
initTonschalter();
initUpdate();
initNeuigkeiten();

const istGueltig = (p) => Array.isArray(p?.g?.b) && !!p.o && p.g.b.length === p.g.f?.n ** 2;

function ladeSpielstand() {
  let stand = lies(SCHLUESSEL.partie);
  if (!stand?.o) stand = wandleAltenStand(stand?.g ? stand : null) || stand;
  if (istGueltig(stand)) state.partie = stand;
  const { partie } = state;
  if (partie.da === undefined) {
    partie.da = partie.hist.length > 0;
    partie.gezaehlt = !!engine.ende(partie.g);
  }
  // Zuletzt beendete Partie aus der Zeit vor dem Archiv
  if (!partie.pid && engine.ende(partie.g)) {
    archiviere();
    sichern();
  }
}

ladeSpielstand();
geheZu(location.hash.slice(1) || 'menue', true);
zeigeNeuigkeiten(); // vor weiter(), damit eine Partie mit Zeitlimit wartet
if (state.partie.da) weiter();
