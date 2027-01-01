import { $ } from '../../lib/dom.js';
import { botVon } from '../../data/bots.js';
import { koordAn, sichern, spruecheAn, state } from '../../state/zustand.js';
import { AKTIONEN } from '../../ui/aktionsleiste.js';
import { zeichne } from '../../ui/ansicht.js';
import { geheZu, oeffneAnleitung } from '../../router.js';
import { holeRat, verwirfRat } from './coach.js';
import { schweig } from './spruch.js';

// Dialog „Optionen“ während der Partie
export function initOptionen() {
  $('coach').onchange = (e) => {
    state.partie.coach = e.target.checked;
    if (!state.partie.coach) verwirfRat();
    sichern();
    zeichne();
    if (state.partie.coach && state.rat) {
      state.rat.zu = false;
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
    $('sprueche').checked = spruecheAn();
    $('spruchzeile').hidden = !botVon(state.partie.o);
    $('opt').showModal();
  };
  $('koord').onchange = (e) => {
    state.partie.koord = e.target.checked;
    sichern();
    zeichne();
  };
  $('sprueche').onchange = (e) => {
    state.partie.sprueche = e.target.checked;
    if (!e.target.checked) schweig();
    sichern();
  };
  $('ozu').onclick = () => $('opt').close();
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
