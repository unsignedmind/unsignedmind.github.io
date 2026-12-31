// Anleitung: Kapitelliste, Figuren und Modi. Die Bilder zur Zugweise berechnet die Spiellogik.
import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { L, MODI, NAME } from '../../i18n/sprache.js';
import { figurSvg, miniBrett, modusBild } from '../../ui/figuren.js';
import { geheZu } from '../../router.js';

function zeigeKapitel() {
  $('kapitel').innerHTML = [
    [
      'basis',
      L('Grundregeln', 'Basics'),
      L('Aufstellen, ziehen, gewinnen', 'Setting up, moving, winning'),
      5,
    ],
    [
      'figuren',
      L('Figuren', 'Pieces'),
      L('Wie sie ziehen und schlagen', 'How they move and capture'),
      2,
    ],
    ['modi', L('Modi', 'Modes'), L('Fünf Spielarten im Überblick', 'Five ways to play'), 4],
    [
      'hilfen',
      L('Coach und Zeit', 'Coach and clock'),
      L('Tipps, Zeitlimit, Rückblick, Rätsel', 'Hints, time limit, review, puzzles'),
      3,
    ],
  ]
    .map(
      ([k, a, b, f]) =>
        `<button class="karte2" data-kap="regeln-${k}"><span><b>${a}</b><small>${b}</small></span>${figurSvg(f, 0)}</button>`,
    )
    .join('');
}

function zeigeFiguren() {
  $('arten').innerHTML = [
    [
      4,
      L(
        'Gerade, beliebig weit. Eine Figur im Weg stoppt ihn.',
        'Straight, any distance. A piece in the way stops it.',
      ),
    ],
    [
      3,
      L(
        'Schräg, beliebig weit, auch über den Rand. Eine Figur im Weg stoppt ihn.',
        'Diagonally, any distance, across the edge too. A piece in the way stops it.',
      ),
    ],
    [
      2,
      L(
        'Zwei vor, eins zur Seite. Springt über alles hinweg.',
        'Two ahead, one to the side. Jumps over everything.',
      ),
    ],
    [
      1,
      L(
        'Ein Feld vor, schlägt schräg (Ringe). Über den gegnerischen Rand wird er zur Dame.',
        "One square ahead, captures diagonally (rings). Crossing the opponent's edge turns it into a queen.",
      ),
    ],
    [
      5,
      L(
        'Wie Turm und Läufer zusammen. Entsteht aus einem Bauern oder wird im Armee-Modus gekauft.',
        'Rook and bishop combined. Comes from a pawn or is bought in Army mode.',
      ),
    ],
  ]
    .map(([t, txt]) => {
      const b = Array(25).fill(0),
        s = t === 1 ? 1 : 16,
        k = {};
      b[s] = t;
      engine.ziele({ f: engine.feld(5), b }, s, (q) => (k[q] = t === 1 ? 's' : 'z'));
      if (t === 1) k[21] = 'z';
      return `<div class="art">${miniBrett(5, b, k)}<div><h2>${NAME[t]}</h2><p>${txt}</p></div></div>`;
    })
    .join('');
}

function zeigeModusregeln() {
  $('rmodi').innerHTML = Object.entries(MODI)
    .map(
      ([k, [a, b]]) =>
        `<div class="modusregel">${modusBild(k)}<div><h2>${a}</h2><p>${b}</p></div></div>`,
    )
    .join('');
}

export function zeigeAnleitung() {
  zeigeKapitel();
  zeigeFiguren();
  zeigeModusregeln();
}

export function initAnleitung() {
  $('kapitel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-kap]');
    if (b) geheZu(b.dataset.kap);
  });
}
