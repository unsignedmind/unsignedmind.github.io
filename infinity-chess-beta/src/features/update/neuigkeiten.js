import { $ } from '../../lib/dom.js';
import { NEUESTE, neuSeit } from '../../data/neuigkeiten.js';
import { L } from '../../i18n/sprache.js';
import { lies, liesText, SCHLUESSEL, schreibe } from '../../state/speicher.js';

// Zeigt beim ersten Start einer neuen Version, was seit der letzten auf diesem Gerät dazugekommen ist.
// Das läuft bewusst in der neuen Version: Die alte kennt deren Neuigkeiten noch nicht.
const merke = () => schreibe(SCHLUESSEL.neuigkeiten, NEUESTE);

const schonGespielt = () => Object.values(SCHLUESSEL).some((s) => liesText(s) !== null);

// Der Service Worker hinterlässt das, wenn er eine ältere Version ersetzt. Das gilt auch ohne gespeicherte Partie.
async function istAktualisiert() {
  try {
    return !!(await caches.match('aktualisiert'));
  } catch {
    return false; // kein Zugriff auf den Zwischenspeicher
  }
}

export async function zeigeNeuigkeiten() {
  let gesehen = lies(SCHLUESSEL.neuigkeiten);
  // Ohne Vermerk: entweder zum ersten Mal hier und nichts verpasst, oder aus einer Version ohne diese Liste.
  // Gewartet wird nur ohne Spielstand, eine laufende Uhr sieht das Pop-up also immer sofort.
  if (gesehen === null) gesehen = schonGespielt() || (await istAktualisiert()) ? 0 : NEUESTE;
  const neu = neuSeit(gesehen);
  if (!neu.length) return merke();
  zeigeListe(neu);
}

function zeigeListe(neu) {
  $('neuliste').innerHTML = neu
    .map((n) => L(n.de, n.en))
    .map(([titel, text]) => `<li><b>${titel}</b>${text}</li>`)
    .join('');
  $('neues').showModal();
}

export function initNeuigkeiten() {
  // In den Einstellungen gibt es die ganze Liste
  $('wasneu').onclick = () => {
    zeigeListe(neuSeit(0));
    $('neuliste').scrollTop = 0;
  };
  $('neux').onclick = $('neuzu').onclick = () => $('neues').close();
  // Erst beim Schließen, egal auf welchem Weg: Wer die App vorher beendet, sieht die Liste noch einmal
  $('neues').addEventListener('close', merke);
}
