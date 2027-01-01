// Was seit der letzten Version auf diesem Gerät dazugekommen ist.
// Das läuft bewusst in der neuen Version: Die alte kennt deren Neuigkeiten noch nicht.
import { NEUESTE, neuSeit, type Neuigkeit } from '../../data/neuigkeiten.js';
import { beimSchliessen, oeffne } from '../../state/dialog.ts';
import { baueLager } from '../../state/lager.ts';
import { istZahl, lies, liesText, SCHLUESSEL, schreibe } from '../../state/speicher.ts';

export const neuigkeitenLager = baueLager(() => ({ liste: [] as readonly Neuigkeit[] }));

const merke = () => void schreibe(SCHLUESSEL.neuigkeiten, NEUESTE);
// Erst beim Schließen, egal auf welchem Weg: Wer die App vorher beendet, sieht die Liste noch einmal
beimSchliessen('neues', merke);

const schonGespielt = () => Object.values(SCHLUESSEL).some((s) => liesText(s) !== null);

// Der Service Worker hinterlässt das, wenn er eine ältere Version ersetzt. Das gilt auch ohne gespeicherte Partie.
async function istAktualisiert(): Promise<boolean> {
  try {
    return !!(await caches.match('aktualisiert'));
  } catch {
    return false; // kein Zugriff auf den Zwischenspeicher
  }
}

function zeige(liste: readonly Neuigkeit[]): void {
  neuigkeitenLager.setze({ liste });
  oeffne('neues');
}

// Beim Start
export async function zeigeNeuigkeiten(): Promise<void> {
  const gemerkt = lies(SCHLUESSEL.neuigkeiten);
  // Ohne Vermerk: entweder zum ersten Mal hier und nichts verpasst, oder aus einer Version ohne diese Liste.
  // Gewartet wird nur ohne Spielstand, eine laufende Uhr sieht das Pop-up also immer sofort.
  const gesehen = istZahl(gemerkt)
    ? gemerkt
    : schonGespielt() || (await istAktualisiert())
      ? 0
      : NEUESTE;
  const neu = neuSeit(gesehen);
  if (neu.length) zeige(neu);
  else merke();
}

// Aus den Einstellungen
export const zeigeAlleNeuigkeiten = (): void => zeige(neuSeit(0));
