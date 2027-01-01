// Elo je Modus im Profil, umschaltbar nach Brettgröße. Ein Tipp auf eine Zeile öffnet die Kurve dazu.
import { $ } from '../../lib/dom.js';
import { anzahl } from '../../i18n/format.js';
import { L, MODI } from '../../i18n/sprache.js';
import { modusBild } from '../../ui/figuren.js';
import { partien } from '../archiv/daten.js';
import { eloStand } from '../statistik/elo.js';
import { oeffneKurve } from './kurve.js';

let brett = 5, // gezeigte Größe
  zuletzt = null; // danach gilt die Größe der neuesten Partie

function zeile([art, [name]]) {
  const x = eloStand({ art, n: brett }),
    n = x.s + x.n + x.r;
  if (!n)
    return `<div class="elo nie">${modusBild(art)}<span><b>${name}</b><small>${L('Noch nicht gewertet', 'Not rated yet')}</small></span></div>`;
  const plus = x.elo - (x.verlauf.at(-2) ?? x.elo); // durch die letzte Partie
  return `<button type="button" class="elo" data-art="${art}">${modusBild(art)}<span><b>${name}</b><small>${anzahl(n, L('Partie', 'game'), L('Partien', 'games'))}</small></span><strong>${x.elo}<small class="${plus < 0 ? 'ab' : 'auf'}">${plus < 0 ? '−' : plus ? '+' : '±'}${Math.abs(plus)}</small></strong><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>`;
}

export function zeigeElo() {
  if (partien[0] && partien[0].id !== zuletzt) {
    zuletzt = partien[0].id;
    brett = partien[0].o.n;
  }
  $('elobrett').innerHTML = [5, 6, 7]
    .map(
      (n) =>
        `<button type="button" data-n="${n}" aria-pressed="${n === brett}">${n} × ${n}</button>`,
    )
    .join('');
  $('elos').innerHTML = Object.entries(MODI).map(zeile).join('');
}

export function initElo() {
  $('elobrett').addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    brett = +b.dataset.n;
    zeigeElo();
    $('elobrett').querySelector('[aria-pressed=true]').focus();
  });
  $('elos').addEventListener('click', (e) => {
    const art = e.target.closest('[data-art]')?.dataset.art;
    if (art) oeffneKurve({ art, n: brett });
  });
}
