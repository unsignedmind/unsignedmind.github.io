import { $ } from '../../lib/dom.js';
import { DU, L, MODI } from '../../i18n/sprache.js';
import { state } from '../../state/zustand.js';
import { AKTIONEN } from '../../ui/aktionsleiste.js';
import { modusBild } from '../../ui/figuren.js';
import { geheZu, registriereRoute } from '../../router.js';
import { beginneEinkauf } from './armee.js';
import { neuesSpiel } from '../partie/neu.js';
import { nachRueckfrage } from '../partie/rueckfrage.js';

// Moduswahl und Einstellungen einer neuen Partie
let art = 'klassisch';

// Gewählter Wert einer Gruppe von Radioknöpfen
const rad = (n) => document.querySelector(`input[name=${n}]:checked`).value;

// Zeitlimit in Sekunden, auf 3 bis 300 begrenzt
const sek = () => Math.min(300, Math.max(3, Math.round(+$('sek').value) || 10));

function aktualisiereFormular() {
  const z = rad('sp') === '2';
  $('staerke').hidden = $('hilfezeile').hidden = z;
  $('n0').textContent = z ? L('Hell', 'Light') : DU;
  $('n1').textContent = z ? L('Dunkel', 'Dark') : 'Bot';
  $('sekunden').hidden = !$('mitzeit').checked;
  $('weitzeile').hidden = !z && $('hilfe').checked; // im Coach enthalten
}

// Zeigt die zuletzt gewählten Einstellungen, der Modus kommt aus der Auswahl davor
function fuelleFormular(modus) {
  const o = state.partie.o;
  art = modus;
  for (const i of ['m' + o.sp, 'g' + o.n, 'l' + o.level, 'b' + o.start]) $(i).checked = true;
  $('hilfe').checked = o.wahl ?? !!o.hilfe;
  $('mitzoom').checked = !!o.zoom;
  $('mitzeit').checked = !!o.zeit;
  $('sek').value = o.zeit || state.partie.sek || 10;
  $('eintitel').textContent = MODI[art][0];
  $('einmodus').innerHTML = modusBild(art) + `<span>${MODI[art][1]}</span>`;
  $('los').textContent =
    art === 'armee' ? L('Weiter zur Armee', 'Choose your army') : L('Los geht’s', 'Start');
  aktualisiereFormular();
}

// Kacheln der Moduswahl auf der Startseite in der aktuellen Sprache
export function zeigeModi() {
  $('modi').innerHTML =
    Object.entries(MODI)
      .map(
        ([k, [name]]) =>
          `<button class="kachel" data-art="${k}">${modusBild(k)}<b>${name}</b></button>`,
      )
      .join('') +
    `<button class="kachel" data-geh="regeln"><div class="mini frage" aria-hidden="true"><i class="q">?</i></div><b>${L('Anleitung', 'How to play')}</b></button>`;
}

export function initEinrichten() {
  registriereRoute('einrichten', {
    betrete(vorher) {
      if (!vorher) fuelleFormular(state.partie.o.art);
    },
  });
  AKTIONEN.nochmal = () => {
    fuelleFormular(state.partie.o.art);
    geheZu('einrichten');
  };

  $('form').addEventListener('change', aktualisiereFormular);
  $('zm').onclick = () => {
    $('sek').value = Math.max(3, sek() - 5);
  };
  $('zp').onclick = () => {
    $('sek').value = sek() < 5 ? 5 : Math.min(300, sek() + 5);
  };
  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.partie.sek = sek();
    const o = {
      sp: +rad('sp'),
      art,
      n: +rad('n'),
      level: +rad('level'),
      start: +rad('start'),
      zeit: $('mitzeit').checked ? sek() : 0,
      hilfe: $('hilfe').checked,
      zoom: $('mitzoom').checked,
    };
    if (art === 'armee') beginneEinkauf(o, 0, []);
    else nachRueckfrage(() => neuesSpiel(o));
  });
  // „Sofort spielen“: letzte Einstellungen ohne Umweg über das Formular
  const sofort = () => {
    const { o: alt } = state.partie,
      o = { ...alt, hilfe: alt.wahl ?? !!alt.hilfe }; // nach dem Rückblick ist der Coach sonst noch an
    if (o.art === 'armee') beginneEinkauf(o, 0, []);
    else nachRueckfrage(() => neuesSpiel(o));
  };
  $('mliste').addEventListener('click', (e) => {
    if (e.target.closest('#sofort')) sofort();
  });
  $('modi').addEventListener('click', (e) => {
    const b = e.target.closest('[data-art]');
    if (b) {
      fuelleFormular(b.dataset.art);
      geheZu('einrichten');
    }
  });
}
