import { $ } from '../../lib/dom.js';
import { botMax, naechsterBot } from '../../data/botelo.js';
import { botVon } from '../../data/bots.js';
import { DU, L, MODI } from '../../i18n/sprache.js';
import { state } from '../../state/zustand.js';
import { AKTIONEN } from '../../ui/aktionsleiste.js';
import { mitVorzeichen, stufenName } from '../../ui/beschriftung.js';
import { gesicht } from '../../ui/gesicht.js';
import { modusBild } from '../../ui/figuren.js';
import { geheZu, registriereRoute } from '../../router.js';
import { beginneEinkauf } from './armee.js';
import { neuesSpiel } from '../partie/neu.js';
import { eloNach, eloStand } from '../statistik/elo.js';
import { nachRueckfrage } from '../partie/rueckfrage.js';

// Moduswahl und Einstellungen einer neuen Partie
let art = null; // null: Formular noch nicht ausgefüllt

// Gewählter Wert einer Gruppe von Radioknöpfen
const rad = (n) => document.querySelector(`input[name=${n}]:checked`).value;

// Zeitlimit in Sekunden, auf 3 bis 300 begrenzt
const sek = () => Math.min(300, Math.max(3, Math.round(+$('sek').value) || 10));

// Regler für den Bot: Bereich je nach Brett, dazu die eigene Elo und was auf dem Spiel steht
function zeigeStaerke() {
  const n = +rad('n'),
    r = $('elo');
  r.max = botMax(art, n);
  const elo = +r.value,
    stufe = stufenName({ art, n, elo }),
    bot = botVon({ sp: 1, elo });
  r.setAttribute('aria-valuetext', `${bot.name}, ${elo}, ${stufe}`);
  $('botbild').innerHTML = gesicht({ sp: 1, elo });
  $('botname').textContent = bot.name;
  $('eloname').textContent = `${elo} · ${stufe}`;
  $('botsatz').textContent = L(...bot.satz);
  if (rad('sp') === '1') $('n1').textContent = bot.name;
  $('elomin').textContent = r.min;
  $('elomax').textContent = r.max;
  const eigene = eloStand({ art, n }).elo,
    um = (ausgang) => mitVorzeichen(eloNach({ art, n }, elo, ausgang) - eigene);
  $('eloeigen').textContent = L(
    `Deine Elo in ${MODI[art][0]}, ${n} × ${n}: ${eigene}`,
    `Your Elo in ${MODI[art][0]}, ${n} × ${n}: ${eigene}`,
  );
  $('einsatz').textContent = L(
    `Sieg ${um('s')}, Remis ${um('r')}, Niederlage ${um('n')}`,
    `Win ${um('s')}, draw ${um('r')}, loss ${um('n')}`,
  );
  $('einsatz').hidden = !$('gewertet').checked;
}

// Stellt den Regler auf den Bot, der am besten zur eigenen Elo auf diesem Brett passt
function waehleBot(n) {
  $('elo').max = botMax(art, n);
  $('elo').value = naechsterBot(art, n, eloStand({ art, n }).elo);
}

function aktualisiereFormular() {
  const z = rad('sp') === '2';
  $('staerke').hidden = $('wertzeile').hidden = z;
  const gewertet = !z && $('gewertet').checked;
  $('zeitzeile').hidden = gewertet;
  $('hilfezeile').hidden = z || gewertet;
  $('n0').textContent = z ? L('Hell', 'Light') : DU;
  if (z) $('n1').textContent = L('Dunkel', 'Dark');
  zeigeStaerke();
  $('sekunden').hidden = !$('mitzeit').checked;
  $('weitzeile').hidden = !z && !gewertet && $('hilfe').checked; // im Coach enthalten
}

// Zeigt die zuletzt gewählten Einstellungen, der Modus kommt aus der Auswahl davor. Ohne elo passt der Bot zur eigenen.
function fuelleFormular(modus, elo) {
  const o = state.partie.o;
  art = modus;
  for (const i of ['m' + o.sp, 'g' + o.n, 'b' + o.start]) $(i).checked = true;
  waehleBot(o.n);
  if (elo) $('elo').value = elo;
  $('gewertet').checked = !!state.partie.gewertet;
  $('hilfe').checked = o.wahl ?? !!o.hilfe;
  $('mitzoom').checked = !!o.zoom;
  $('mitzeit').checked = o.gewertet ? !!state.partie.mitzeit : !!o.zeit;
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
    `<button class="kachel" data-geh="regeln"><div class="mini frage" aria-hidden="true"><i class="q">?</i></div><b>${L('Lernen', 'Learn')}</b></button>`;
}

export function initEinrichten() {
  registriereRoute('einrichten', {
    betrete() {
      if (!art) fuelleFormular(state.partie.o.art, state.partie.o.elo);
    },
  });
  AKTIONEN.nochmal = () => {
    fuelleFormular(state.partie.o.art, state.partie.o.elo);
    geheZu('einrichten');
  };

  $('form').addEventListener('change', (e) => {
    if (e.target.name === 'n') waehleBot(+e.target.value);
    aktualisiereFormular();
  });
  $('elo').addEventListener('input', zeigeStaerke);
  $('zm').onclick = () => {
    $('sek').value = Math.max(3, sek() - 5);
  };
  $('zp').onclick = () => {
    $('sek').value = sek() < 5 ? 5 : Math.min(300, sek() + 5);
  };
  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const sp = +rad('sp'),
      gewertet = sp === 1 && $('gewertet').checked;
    // Merkt sich, was eine gewertete Partie nicht nutzt, für die nächste freie
    state.partie.sek = sek();
    state.partie.mitzeit = $('mitzeit').checked;
    state.partie.gewertet = $('gewertet').checked;
    const o = {
      sp,
      art,
      n: +rad('n'),
      elo: +$('elo').value,
      gewertet,
      start: +rad('start'),
      zeit: !gewertet && $('mitzeit').checked ? sek() : 0,
      hilfe: !gewertet && $('hilfe').checked,
      wahl: $('hilfe').checked,
      zoom: $('mitzoom').checked,
    };
    if (art === 'armee') beginneEinkauf(o, 0, []);
    else nachRueckfrage(() => neuesSpiel(o));
  });
  // „Sofort spielen“: letzte Einstellungen ohne Umweg über das Formular
  const sofort = () => {
    const { o: alt } = state.partie,
      // Nach dem Rückblick ist der Coach sonst noch an, gewertet gibt es ihn nie
      o = { ...alt, hilfe: !alt.gewertet && (alt.wahl ?? !!alt.hilfe) };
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
