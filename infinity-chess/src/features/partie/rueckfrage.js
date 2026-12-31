import { $ } from '../../lib/dom.js';
import { L } from '../../i18n/sprache.js';
import { istGewertet, partieLaeuft, state } from '../../state/zustand.js';
import { eloText } from '../../ui/beschriftung.js';
import { gibAuf } from '../statistik/daten.js';
import { eloNach, eloStand } from '../statistik/elo.js';

let danach = null;

// Hat der Spieler gegen den Bot schon gesetzt oder gezogen?
const selbstGezogen = () => state.partie.hist.some((h) => h.g.turn === 0);

// Führt fn aus, fragt aber vorher nach, wenn dadurch eine laufende Partie verloren geht
export function nachRueckfrage(fn) {
  const gewertet = istGewertet();
  if (!partieLaeuft() || !(gewertet ? selbstGezogen() : state.partie.hist.length > 1)) return fn();
  danach = fn;
  const { art, elo } = state.partie.o;
  $('ft').textContent = gewertet
    ? L('Gewertete Partie aufgeben?', 'Resign the rated game?')
    : L('Laufende Partie ersetzen?', 'Replace the current game?');
  $('ftext').textContent = gewertet
    ? L(
        'Deine angefangene Partie zählt dann als Niederlage. ',
        'Your unfinished game will count as a loss. ',
      ) + eloText({ vor: eloStand(art).elo, nach: eloNach(art, elo, 'n') })
    : L('Deine angefangene Partie geht dabei verloren.', 'Your unfinished game will be lost.');
  $('fja').textContent = gewertet
    ? L('Aufgeben und neu starten', 'Resign and start new')
    : L('Neue Partie starten', 'Start new game');
  $('frage').showModal();
}

export function initRueckfrage() {
  $('fja').onclick = () => {
    $('frage').close();
    if (istGewertet()) gibAuf();
    danach?.();
  };
  $('fnein').onclick = () => $('frage').close();
}
