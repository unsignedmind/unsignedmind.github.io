// Partie vorzeitig beenden: Aufgeben und Remis anbieten, die Knöpfe unter dem Brett
import * as engine from '../../engine/index.js';
import { rechne } from '../../engine/rechner.js';
import { L } from '../../i18n/sprache.js';
import { istBot, istGewertet, partieLaeuft, sichern, state } from '../../state/zustand.js';
import { zeichne } from '../../ui/ansicht.js';
import { derBot, eloText, wer } from '../../ui/beschriftung.js';
import { archiviere } from '../archiv/daten.js';
import { spieleEnde } from '../../ui/ton.js';
import { pruefePartie } from '../erfolge/stand.js';
import { zaehle } from '../statistik/daten.js';
import { eloNach, eloStand } from '../statistik/elo.js';
import { brichAb } from './ablauf.js';
import { frage, hatGezogen } from './rueckfrage.js';
import { sprich } from './spruch.js';

// Gegen den Bot gibt immer der Spieler auf, zu zweit wer am Zug ist
const werGibtAuf = () => (state.partie.o.sp === 1 ? 0 : state.partie.g.turn);

// Vor der ersten eigenen Figur gibt es nichts aufzugeben, bei der Übergabe des Geräts ist niemand dran
export const kannAufgeben = () => partieLaeuft() && !state.partie.decke && hatGezogen(werGibtAuf());

// Remis nur zwischen den Zügen, wenn man selbst dran ist, und je Stellung einmal
export const kannRemis = () => {
  const { g, hist, remisBei } = state.partie;
  return (
    kannAufgeben() &&
    !engine.setzen(g) &&
    !istBot() &&
    state.vorbereitung === null &&
    remisBei !== hist.length
  );
};

const eloBei = (ausgang) => {
  const { o } = state.partie;
  return istGewertet()
    ? ' ' + eloText({ vor: eloStand(o).elo, nach: eloNach(o, o.elo, ausgang) })
    : '';
};

// beendeStellung trägt das Ende in die Stellung ein
function beende(beendeStellung) {
  if (!partieLaeuft()) return; // der Bot hat während der Rückfrage gewonnen oder verloren
  brichAb();
  beendeStellung(state.partie.g);
  state.partie.aus = '';
  zaehle();
  pruefePartie();
  archiviere();
  sichern();
  zeichne();
  spieleEnde(engine.ende(state.partie.g), state.partie.o.sp === 1);
  sprich();
}

export function frageAufgeben() {
  if (!kannAufgeben()) return;
  const { o, gezaehlt } = state.partie,
    p = werGibtAuf();
  const text =
    o.sp === 2
      ? L(`${wer(1 - p)} gewinnt dann.`, `${wer(1 - p)} will win.`)
      : gezaehlt
        ? derBot() + L(' gewinnt dann.', ' will win.')
        : L('Das zählt als Niederlage.', 'This counts as a loss.');
  frage({
    titel:
      o.sp === 2
        ? L(`Gibt ${wer(p)} auf?`, `Does ${wer(p)} resign?`)
        : L('Partie aufgeben?', 'Resign the game?'),
    text: text + eloBei('n'),
    ja: L('Aufgeben', 'Resign'),
    danach: () => beende((g) => engine.gibAuf(g, p)),
  });
}

export function frageRemis() {
  if (!kannRemis()) return;
  const { o, g } = state.partie,
    p = g.turn;
  if (o.sp === 1)
    return frage({
      titel: L('Remis anbieten?', 'Offer a draw?'),
      text:
        L(
          `Nimmt ${derBot(true)} an, endet die Partie sofort.`,
          `If ${derBot(true)} accepts, the game ends now.`,
        ) + eloBei('r'),
      ja: L('Anbieten', 'Offer'),
      danach: bieteBotRemis,
    });
  merkeAngebot();
  frage({
    titel: L(`${wer(p)} bietet Remis an`, `${wer(p)} offers a draw`),
    text: L(`Nimmt ${wer(1 - p)} an?`, `Does ${wer(1 - p)} accept?`),
    ja: L('Annehmen', 'Accept'),
    nein: L('Ablehnen', 'Decline'),
    danach: () => beende(engine.einigeRemis),
  });
}

function merkeAngebot() {
  state.partie.remisBei = state.partie.hist.length;
  sichern();
  zeichne();
}

async function bieteBotRemis() {
  if (!kannRemis()) return;
  merkeAngebot();
  const { partie, lauf } = state,
    { g } = partie,
    zuege = partie.hist.length;
  const antwort = await rechne('remisAntwort', g, 300);
  // Inzwischen weitergespielt, zurückgenommen oder neu begonnen: Das Angebot ist hinfällig
  if (state.partie !== partie || partie.g !== g || partie.hist.length !== zuege) return;
  if (state.lauf !== lauf || state.bildschirm !== 'partie' || !partieLaeuft()) return;
  if (antwort === 'ja') return beende(engine.einigeRemis);
  const n = engine.RUHE_FUER_REMIS / 2;
  frage({
    titel: derBot() + L(' lehnt ab', ' declines'),
    text:
      antwort === 'frueh'
        ? L(
            `${derBot()} denkt erst darüber nach, wenn ${n} Züge pro Seite nichts geschlagen wurde.`,
            `${derBot()} will only consider a draw after ${n} moves each without a capture.`,
          )
        : derBot() + L(' glaubt, besser zu stehen.', ' expects to win.'),
    ja: L('Weiterspielen', 'Keep playing'),
    nein: null,
  });
}
