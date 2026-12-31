import { $ } from '../../lib/dom.js';
import { anzahl } from '../../i18n/format.js';
import { L, STUFE } from '../../i18n/sprache.js';
import { zahlen } from '../../ui/kennzahlen.js';
import { registriereRoute } from '../../router.js';
import { partien } from '../archiv/daten.js';
import { statistik } from './daten.js';

function zeigeStatistik() {
  const l = [3, 0, 1, 2].map((i) => [STUFE[i], statistik[i] || { s: 0, n: 0, r: 0, c: 0 }]),
    sum = (k) => l.reduce((a, [, x]) => a + x[k], 0);
  $('szahl').innerHTML = zahlen([
    [L('Partien', 'Games'), sum('s') + sum('n') + sum('r')],
    [L('Siege', 'Wins'), sum('s')],
    [L('Beste Siegesserie', 'Best win streak'), statistik.best || 0],
  ]);
  $('panzahl').textContent = partien.length
    ? anzahl(partien.length, L('Partie', 'game'), L('Partien', 'games')) +
      L(' zum Analysieren', ' to review')
    : L('Noch keine gespeichert', 'None saved yet');
  $('stufen').innerHTML = l
    .map(([n, x]) => {
      const g = x.s + x.n + x.r;
      return `<div class="stufe"><b><span>${n}</span><span>${g ? Math.round((x.s / g) * 100) + ' %' : ''}</span></b><div class="balken" aria-hidden="true"><i style="width:${g ? (x.s / g) * 100 : 0}%"></i><i style="width:${g ? (x.r / g) * 100 : 0}%"></i></div><p class="leise">${g ? anzahl(x.s, L('Sieg', 'win'), L('Siege', 'wins')) + (x.c ? ` (${x.c} ${L('mit Coach', 'with coach')})` : '') + ', ' + anzahl(x.n, L('Niederlage', 'loss'), L('Niederlagen', 'losses')) + (x.r ? ', ' + anzahl(x.r, L('remis', 'draw'), L('remis', 'draws')) : '') : L('Noch keine Partie', 'No games yet')}</p></div>`;
    })
    .join('');
}

export const initStatistik = () => registriereRoute('statistik', { betrete: zeigeStatistik });
