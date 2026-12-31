import { $ } from '../../lib/dom.js';
import { anzahl, wann } from '../../i18n/format.js';
import { L, MODI } from '../../i18n/sprache.js';
import { beschreibe, farbe } from '../../ui/beschriftung.js';
import { miniBrett } from '../../ui/figuren.js';
import { registriereRoute } from '../../router.js';
import { partien, spieleNach } from './daten.js';
import { rueckblick } from '../rueckblick/analyse.js';

// Karte einer Partie, ein Tipp darauf öffnet den Rückblick
export function partieKarte(p) {
  const bot = p.o.sp === 1,
    erg =
      p.s < 0
        ? L('Remis', 'Draw')
        : bot
          ? p.s
            ? L('Verloren', 'Lost')
            : L('Gewonnen', 'Won')
          : farbe(p.s) + L(' gewinnt', ' wins'),
    k = p.s < 0 ? '' : bot ? (p.s ? 'n' : 's') : '';
  return `<button class="karte2 partie ${k}" data-partie="${p.id}">${miniBrett(p.g.f.n, Object.fromEntries(p.g.b.map((x, i) => [i, x]).filter(([, x]) => x)))}<span><b>${erg}</b><small>${MODI[p.o.art][0]}, ${beschreibe(p.o)}<br>${wann(p.id)}, ${anzahl(p.z.length, L('Zug', 'move'), L('Züge', 'moves'))}${p.v ? L(', neu gespielt ab Rückblick', ', replayed from review') : ''}</small></span></button>`;
}

// Bildschirm „Vergangene Partien“
function zeigePartien() {
  $('pliste').innerHTML = partien.length ? partien.map(partieKarte).join('') : keinePartien();
}

export const keinePartien = () =>
  `<p class="leer">${L('Noch keine beendete Partie. Sobald du eine zu Ende spielst, findest du sie hier.', 'No finished games yet. Once you finish one, you will find it here.')}</p>`;

export function initArchiv() {
  registriereRoute('partien', { betrete: zeigePartien });
  const oeffne = (e) => {
    const b = e.target.closest('[data-partie]'),
      p = b && partien.find((p) => p.id === +b.dataset.partie);
    if (p) rueckblick(spieleNach(p), p.id);
  };
  for (const id of ['pliste', 'letzte']) $(id).addEventListener('click', oeffne);
}
