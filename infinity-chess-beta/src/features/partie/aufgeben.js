// Aufgeben, über den Dialog „Optionen“ während der Partie
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.js';
import { istGewertet, partieLaeuft, sichern, state } from '../../state/zustand.js';
import { zeichne } from '../../ui/ansicht.js';
import { eloText, wer } from '../../ui/beschriftung.js';
import { archiviere } from '../archiv/daten.js';
import { zaehle } from '../statistik/daten.js';
import { eloNach, eloStand } from '../statistik/elo.js';
import { brichAb } from './ablauf.js';
import { frage, hatGezogen } from './rueckfrage.js';

// Gegen den Bot gibt immer der Spieler auf, zu zweit wer am Zug ist
const werGibtAuf = () => (state.partie.o.sp === 1 ? 0 : state.partie.g.turn);

// Vor der ersten eigenen Figur gibt es nichts aufzugeben, bei der Übergabe des Geräts ist niemand dran
export const kannAufgeben = () => partieLaeuft() && !state.partie.decke && hatGezogen(werGibtAuf());

function gibPartieAuf(p) {
  if (!partieLaeuft()) return; // der Bot hat während der Rückfrage gewonnen oder verloren
  brichAb();
  engine.gibAuf(state.partie.g, p);
  state.partie.aus = '';
  zaehle();
  archiviere();
  sichern();
  zeichne();
}

export function frageAufgeben() {
  if (!kannAufgeben()) return;
  const { o, gezaehlt } = state.partie,
    p = werGibtAuf();
  const text =
    o.sp === 2
      ? L(`${wer(1 - p)} gewinnt dann.`, `${wer(1 - p)} will win.`)
      : gezaehlt
        ? L('Der Bot gewinnt dann.', 'The bot will win.')
        : L('Das zählt als Niederlage.', 'This counts as a loss.');
  frage({
    titel:
      o.sp === 2
        ? L(`Gibt ${wer(p)} auf?`, `Does ${wer(p)} resign?`)
        : L('Partie aufgeben?', 'Resign the game?'),
    text: istGewertet()
      ? `${text} ${eloText({ vor: eloStand(o).elo, nach: eloNach(o, o.elo, 'n') })}`
      : text,
    ja: L('Aufgeben', 'Resign'),
    danach: () => gibPartieAuf(p),
  });
}
