import { $ } from '../../lib/dom.js';
import { NEUESTE, neuSeit } from '../../data/neuigkeiten.js';
import { L } from '../../i18n/sprache.js';
import { lies, liesText, SCHLUESSEL, schreibe } from '../../state/speicher.js';

// Zeigt beim ersten Start einer neuen Version, was seit der letzten auf diesem Gerät dazugekommen ist.
// Das läuft bewusst in der neuen Version: Die alte kennt deren Neuigkeiten noch nicht.
const merke = () => schreibe(SCHLUESSEL.neuigkeiten, NEUESTE);

// Wer zum ersten Mal hier ist, hat nichts verpasst. Wer schon gespielt hat, kommt aus einer Version ohne diese Liste.
const schonGespielt = () => Object.values(SCHLUESSEL).some((s) => liesText(s) !== null);

export function zeigeNeuigkeiten() {
  const gesehen = lies(SCHLUESSEL.neuigkeiten) ?? (schonGespielt() ? 0 : NEUESTE);
  const neu = neuSeit(gesehen);
  if (!neu.length) return merke();
  $('neuliste').innerHTML = neu
    .map((n) => L(n.de, n.en))
    .map(([titel, text]) => `<li><b>${titel}</b>${text}</li>`)
    .join('');
  $('neues').showModal();
}

export function initNeuigkeiten() {
  $('neux').onclick = $('neuzu').onclick = () => $('neues').close();
  // Erst beim Schließen, egal auf welchem Weg: Wer die App vorher beendet, sieht die Liste noch einmal
  $('neues').addEventListener('close', merke);
}
