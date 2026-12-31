import { $ } from '../../lib/dom.js';
import { koordAn, sichern, state } from '../../state/zustand.js';
import { AKTIONEN } from '../../ui/aktionsleiste.js';
import { zeichne } from '../../ui/ansicht.js';
import { geheZu, oeffneAnleitung } from '../../router.js';
import { frageAufgeben, kannAufgeben } from './aufgeben.js';
import { holeRat, verwirfRat } from './coach.js';

// Dialog „Optionen“ während der Partie
export function initOptionen() {
  $('coach').onchange = (e) => {
    state.partie.coach = e.target.checked;
    if (!state.partie.coach) verwirfRat();
    sichern();
    zeichne();
    if (state.partie.coach && state.rat) {
      state.rat.stufe = Math.max(2, state.rat.stufe);
      zeichne();
    } else if (state.partie.coach) holeRat();
  };
  $('warn').onchange = (e) => {
    state.partie.warn = e.target.checked;
    sichern();
    zeichne();
  };
  $('mehr').onclick = () => {
    $('koord').checked = koordAn();
    $('oauf').hidden = !kannAufgeben();
    $('opt').showModal();
  };
  $('koord').onchange = (e) => {
    state.partie.koord = e.target.checked;
    sichern();
    zeichne();
  };
  $('ozu').onclick = () => $('opt').close();
  $('oauf').onclick = () => {
    $('opt').close();
    frageAufgeben();
  };
  $('oneu').onclick = () => {
    $('opt').close();
    AKTIONEN.nochmal();
  };
  $('oregeln').onclick = () => {
    $('opt').close();
    oeffneAnleitung();
  };
  $('omenue').onclick = () => {
    $('opt').close();
    geheZu('menue');
  };
}
