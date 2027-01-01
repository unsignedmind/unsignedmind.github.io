// Bereich „Profil“: Kennzahlen, Elo und die letzten Partien
import { $ } from '../../lib/dom.js';
import { L } from '../../i18n/sprache.js';
import { zahlen } from '../../ui/kennzahlen.js';
import { registriereRoute } from '../../router.js';
import { keinePartien, partieKarte } from '../archiv/archiv.js';
import { partien } from '../archiv/daten.js';
import { zeigeVitrine } from '../erfolge/erfolge.js';
import { statistik } from '../statistik/daten.js';
import { initElo, zeigeElo } from './elo.js';
import { initKurve } from './kurve.js';

const LETZTE = 5; // so viele Partien stehen direkt im Profil

function zeigeProfil() {
  const stufen = ['elo', 0, 1, 2, 3].map((i) => statistik[i] || { s: 0, n: 0, r: 0 }),
    summe = (k) => stufen.reduce((a, x) => a + x[k], 0);
  $('szahl').innerHTML = zahlen([
    [L('Partien', 'Games'), summe('s') + summe('n') + summe('r')],
    [L('Siege', 'Wins'), summe('s')],
    [L('Beste Serie', 'Best streak'), statistik.best || 0],
  ]);
  zeigeVitrine();
  zeigeElo();
  $('alle').textContent = L(`Alle ${partien.length} ansehen`, `View all ${partien.length}`);
  $('alle').hidden = partien.length <= LETZTE;
  $('letzte').innerHTML = partien.length
    ? partien.slice(0, LETZTE).map(partieKarte).join('')
    : keinePartien();
}

export function initProfil() {
  registriereRoute('profil', { betrete: zeigeProfil });
  initElo();
  initKurve();
}
