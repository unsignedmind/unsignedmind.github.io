import { $ } from '../../lib/dom.js';
import { L } from '../../i18n/sprache.js';
import { istGewertet, partieLaeuft, state } from '../../state/zustand.js';
import { eloText } from '../../ui/beschriftung.js';
import { gibAuf } from '../statistik/daten.js';
import { eloNach, eloStand } from '../statistik/elo.js';

let beiJa = null;

// Hat die Seite p schon gesetzt oder gezogen?
export const hatGezogen = (p) => state.partie.hist.some((h) => h.g.turn === p);

// Öffnet die Rückfrage, danach läuft nur nach einem Ja. Mit nein: null ist es nur ein Hinweis.
export function frage({ titel, text, ja, nein = L('Abbrechen', 'Cancel'), danach = null }) {
  beiJa = danach;
  $('ft').textContent = titel;
  $('ftext').textContent = text;
  $('fja').textContent = ja;
  $('fnein').textContent = nein;
  $('fnein').hidden = !nein;
  $('frage').showModal();
}

// Führt fn aus, fragt aber vorher nach, wenn dadurch eine laufende Partie verloren geht
export function nachRueckfrage(fn) {
  const gewertet = istGewertet();
  if (!partieLaeuft() || !(gewertet ? hatGezogen(0) : state.partie.hist.length > 1)) return fn();
  const { o } = state.partie;
  if (gewertet)
    frage({
      titel: L('Gewertete Partie aufgeben?', 'Resign the rated game?'),
      text:
        L(
          'Deine angefangene Partie zählt dann als Niederlage. ',
          'Your unfinished game will count as a loss. ',
        ) + eloText({ vor: eloStand(o).elo, nach: eloNach(o, o.elo, 'n') }),
      ja: L('Aufgeben und neu starten', 'Resign and start new'),
      danach() {
        gibAuf();
        fn();
      },
    });
  else
    frage({
      titel: L('Laufende Partie ersetzen?', 'Replace the current game?'),
      text: L(
        'Deine angefangene Partie geht dabei verloren.',
        'Your unfinished game will be lost.',
      ),
      ja: L('Neue Partie starten', 'Start new game'),
      danach: fn,
    });
}

export function initRueckfrage() {
  $('fja').onclick = () => {
    $('frage').close();
    beiJa?.();
  };
  $('fnein').onclick = () => $('frage').close();
}
