import { $ } from '../../lib/dom.js';
import { anzahl } from '../../i18n/format.js';
import { L, MODI } from '../../i18n/sprache.js';
import { zahlen } from '../../ui/kennzahlen.js';
import { registriereRoute } from '../../router.js';
import { partien } from '../archiv/daten.js';
import { statistik } from './daten.js';
import { eloStand } from './elo.js';

// Verlauf der Elo als Linie, der Punkt ist der heutige Stand
function kurve(verlauf) {
  const lo = Math.min(...verlauf),
    hoehe = Math.max(40, Math.max(...verlauf) - lo), // kleine Schwankungen bleiben klein
    punkt = (x, i) => [
      4 + (i / Math.max(1, verlauf.length - 1)) * 112,
      36 - ((x - lo) / hoehe) * 32,
    ];
  const [cx, cy] = punkt(verlauf.at(-1), verlauf.length - 1);
  return `<svg class="verlauf" viewBox="0 0 120 40" aria-hidden="true"><polyline points="${verlauf.map((x, i) => punkt(x, i).join()).join(' ')}"/><circle cx="${cx}" cy="${cy}" r="4"/></svg>`;
}

function eloKarte(art) {
  const x = eloStand(art),
    n = x.s + x.n + x.r;
  const text = n
    ? L('Bestwert ', 'Best ') +
      x.best +
      ' · ' +
      [
        anzahl(x.s, L('Sieg', 'win'), L('Siege', 'wins')),
        anzahl(x.n, L('Niederlage', 'loss'), L('Niederlagen', 'losses')),
        ...(x.r ? [anzahl(x.r, L('Remis', 'draw'), L('Remis', 'draws'))] : []),
      ].join(', ')
    : L('Noch keine gewertete Partie', 'No rated games yet');
  return `<div class="elokarte"><b>${MODI[art][0]}</b>${n ? kurve(x.verlauf) : '<i></i>'}<strong>${x.elo}</strong><p class="leise">${text}</p></div>`;
}

function zeigeStatistik() {
  const l = ['elo', 0, 1, 2, 3].map((k) => statistik[k] || { s: 0, n: 0, r: 0 }),
    sum = (k) => l.reduce((a, x) => a + x[k], 0);
  $('szahl').innerHTML = zahlen([
    [L('Partien', 'Games'), sum('s') + sum('n') + sum('r')],
    [L('Siege', 'Wins'), sum('s')],
    [L('Beste Siegesserie', 'Best win streak'), statistik.best || 0],
  ]);
  $('panzahl').textContent = partien.length
    ? anzahl(partien.length, L('Partie', 'game'), L('Partien', 'games')) +
      L(' zum Analysieren', ' to review')
    : L('Noch keine gespeichert', 'None saved yet');
  $('elos').innerHTML =
    `<h2>${L('Deine Elo', 'Your Elo')}</h2>` + Object.keys(MODI).map(eloKarte).join('');
}

export const initStatistik = () => registriereRoute('statistik', { betrete: zeigeStatistik });
