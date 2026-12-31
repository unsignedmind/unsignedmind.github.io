import { $ } from '../../lib/dom.js';
import { uebersetzeSeite } from '../../i18n/seitentexte.js';
import { sprache, waehleSprache } from '../../i18n/sprache.js';
import { SCHLUESSEL, schreibeText } from '../../state/speicher.js';
import { state } from '../../state/zustand.js';
import { zeigeAnleitung } from '../anleitung/anleitung.js';
import { zeigeModi } from '../einrichten/einrichten.js';
import { zeigeMenue } from '../menue/menue.js';
import { verwirfRat } from '../partie/coach.js';
import { zeigeUpdateTexte } from '../update/update.js';

// Baut alles neu, was beim Wechsel der Sprache nicht ohnehin neu gezeichnet wird
function wendeSpracheAn() {
  uebersetzeSeite();
  for (const b of document.querySelectorAll('#lang button'))
    b.setAttribute('aria-pressed', b.dataset.lang === sprache);
  zeigeModi();
  zeigeAnleitung();
  zeigeUpdateTexte();
  verwirfRat(); // die Begründung ist noch in der alten Sprache
}

export function initSprachwahl() {
  $('lang').addEventListener('click', (e) => {
    const neu = e.target.closest('button')?.dataset.lang;
    if (!neu || neu === sprache) return;
    schreibeText(SCHLUESSEL.sprache, neu);
    waehleSprache(neu);
    state.partie.aus = '';
    wendeSpracheAn();
    zeigeMenue();
    $('aus').className = ''; // Overlay beim nächsten Zeichnen neu beschriften
    $('aus').hidden = true;
  });
  wendeSpracheAn();
}
