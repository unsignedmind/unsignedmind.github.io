import { $ } from '../../lib/dom.js';
import { L } from '../../i18n/sprache.js';
import { hatZuege, sichern, state } from '../../state/zustand.js';
import { AKTIONEN } from '../../ui/aktionsleiste.js';
import { zeichne } from '../../ui/ansicht.js';
import { derBot, eloText, vorzeitigText, wer } from '../../ui/beschriftung.js';
import { botVon } from '../../data/bots.js';
import { gesicht } from '../../ui/gesicht.js';
import { figurSvg } from '../../ui/figuren.js';
import { knoepfe, konfetti } from '../../ui/overlay.js';
import { spiele } from '../../ui/ton.js';
import { weiter } from './ablauf.js';

// Verdeckt das Brett im Blind-Modus zu zweit, bis das Gerät übergeben oder alles aufgestellt ist
export function zeigeDecke() {
  const auf = state.partie.decke === 'auf';
  if (
    $('aus').className === 'decke' &&
    !$('aus').hidden &&
    $('aus').dataset.d === state.partie.decke
  )
    return;
  $('aus').dataset.d = state.partie.decke;
  $('konfetti').innerHTML = '';
  $('ausbild').innerHTML = auf ? figurSvg(4, 0) + figurSvg(4, 1) : figurSvg(4, 1);
  $('austitel').textContent = auf
    ? L('Alle stehen bereit', 'Everyone is ready')
    : L('Dunkel ist dran', "Dark's turn");
  $('austext').textContent = auf
    ? wer(state.partie.g.start) +
      L(' zieht nach dem Aufdecken zuerst.', ' moves first after the reveal.')
    : L('Gib das Gerät weiter. Hell schaut weg.', 'Pass the device on. Light looks away.');
  knoepfe([
    [
      auf ? L('Aufdecken', 'Reveal') : L('Weiter', 'Continue'),
      () => {
        state.partie.decke = null;
        if (auf) spiele('setzen');
        sichern();
        zeichne();
        weiter();
      },
      1,
    ],
  ]);
  $('aus').className = 'decke';
  $('aus').hidden = false;
}

// Ergebnis der beendeten Partie
export function zeigeEnde(e) {
  const bot = state.partie.o.sp === 1,
    figur = botVon(state.partie.o),
    art = e.sieger < 0 ? 'remis' : bot && e.sieger ? 'verloren' : 'sieg';
  $('austitel').textContent =
    art === 'remis'
      ? L('Remis', 'Draw')
      : !bot
        ? wer(e.sieger) + L(' gewinnt!', ' wins!')
        : art === 'sieg'
          ? figur
            ? L(`${figur.name} besiegt!`, `You beat ${figur.name}!`)
            : L('Gewonnen!', 'You win!')
          : figur
            ? L(`${figur.name} gewinnt`, `${figur.name} wins`)
            : L('Verloren', 'You lose');
  $('austext').textContent =
    state.partie.g.auf !== undefined
      ? vorzeitigText(state.partie.g.auf)
      : e.grund === 'ruhe'
        ? art === 'remis'
          ? L(
              'Lange nichts geschlagen, und beide haben gleich viel verloren.',
              'No captures for a while, and both lost the same number of pieces.',
            )
          : L(
              (bot ? (e.sieger ? derBot() + ' hat' : 'Du hast') : wer(e.sieger) + ' hat') +
                ' weniger Figuren verloren.',
              (bot ? (e.sieger ? derBot() : 'You') : wer(e.sieger)) + ' lost fewer pieces.',
            )
        : !bot
          ? wer(1 - e.sieger) + L(' hat nur noch eine Figur.', ' has only one piece left.')
          : art === 'sieg'
            ? derBot() + L(' hat nur noch eine Figur.', ' has only one piece left.')
            : L('Du hast nur noch eine Figur.', 'You have only one piece left.');
  if (state.partie.wertung) {
    const b = document.createElement('b');
    b.textContent = eloText(state.partie.wertung);
    $('austext').append(b);
  }
  $('ausbild').innerHTML =
    art === 'remis'
      ? figurSvg(4, 0) + figurSvg(4, 1)
      : art === 'sieg'
        ? figurSvg(5, e.sieger) + gesicht(state.partie.o)
        : gesicht(state.partie.o) || figurSvg(1, 0);
  if (art === 'sieg') konfetti();
  else $('konfetti').innerHTML = '';
  knoepfe(
    [
      [L('Noch eine Runde', 'Play again'), () => AKTIONEN.nochmal(), 1],
      hatZuege(state.partie) && [L('Rückblick', 'Review'), () => AKTIONEN.rueckblick()],
      [
        L('Brett ansehen', 'View board'),
        () => {
          state.endeZu = true;
          zeichne();
        },
      ],
    ].filter(Boolean),
  );
  $('aus').className = art;
  $('aus').hidden = false;
}
