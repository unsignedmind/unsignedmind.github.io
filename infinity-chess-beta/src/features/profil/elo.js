// Elo je Modus im Profil
import { $ } from '../../lib/dom.js';
import { anzahl } from '../../i18n/format.js';
import { L, MODI } from '../../i18n/sprache.js';
import { modusBild } from '../../ui/figuren.js';
import { eloStand } from '../statistik/elo.js';

// Schalter: auf true stellen, sobald es gewertete Partien gibt. Vorher bliebe der Bereich leer.
const ELO_AN = false;

function zeile([art, [name]]) {
  const x = eloStand(art),
    n = x.s + x.n + x.r;
  if (!n)
    return `<div class="elo nie">${modusBild(art)}<span><b>${name}</b><small>${L('Noch nicht gewertet', 'Not rated yet')}</small></span></div>`;
  const plus = x.elo - (x.verlauf.at(-2) ?? x.elo); // durch die letzte Partie
  return `<div class="elo">${modusBild(art)}<span><b>${name}</b><small>${anzahl(n, L('Partie', 'game'), L('Partien', 'games'))} · ${L('Bestwert', 'Best')} ${x.best}</small></span><strong>${x.elo}<small class="${plus < 0 ? 'ab' : 'auf'}">${plus < 0 ? '−' : plus ? '+' : '±'}${Math.abs(plus)}</small></strong></div>`;
}

export function zeigeElo() {
  $('elobereich').hidden = !ELO_AN;
  if (ELO_AN) $('elos').innerHTML = Object.entries(MODI).map(zeile).join('');
}
