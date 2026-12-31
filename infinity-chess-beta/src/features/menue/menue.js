import { $ } from '../../lib/dom.js';
import { heute } from '../../lib/zeit.js';
import { anzahl } from '../../i18n/format.js';
import { L, MODI } from '../../i18n/sprache.js';
import { partieLaeuft, state } from '../../state/zustand.js';
import { beschreibe } from '../../ui/beschriftung.js';
import { figurSvg } from '../../ui/figuren.js';
import { registriereRoute } from '../../router.js';
import { geloest, serie } from '../raetsel/raetsel.js';

export function zeigeMenue() {
  const t = heute(),
    g = geloest(t),
    s = serie(),
    l = partieLaeuft();
  $('mliste').innerHTML =
    (l
      ? `<button class="karte2 gelb" data-geh="partie"><span>${L('<b>Weiterspielen</b>', '<b>Continue</b>')}<small>${MODI[state.partie.o.art][0]}, ${beschreibe(state.partie.o)}</small></span>${figurSvg(4, 0)}</button>`
      : '') +
    `<button class="karte2${l ? '' : ' gelb'}" data-geh="modus"><span><b>${l ? L('Neue Partie', 'New game') : L('Spielen', 'Play')}</b><small>${L('Gegen den Bot oder zu zweit', 'Against the bot or a friend')}</small></span>${figurSvg(5, 0)}</button>
<button class="karte2 rosa" data-geh="raetsel"><span>${L('<b>Tagesrätsel</b>', '<b>Daily puzzles</b>')}<small>${g === 3 ? L('Heute alles gelöst', 'All solved today') : g ? g + L(' von 3 heute gelöst', ' of 3 solved today') : L('Drei neue Aufgaben', 'Three new challenges')}${s ? L(', Serie ', ', streak ') + anzahl(s, L('Tag', 'day'), L('Tage', 'days')) : ''}</small></span>${figurSvg(2, 1)}</button>
<div class="zwei"><button class="karte2" data-geh="regeln">${L('<b>Anleitung</b>', '<b>How to play</b>')}</button><button class="karte2" data-geh="statistik">${L('<b>Statistik</b>', '<b>Statistics</b>')}</button></div>`;
}

export function initMenue() {
  registriereRoute('menue', { betrete: zeigeMenue });
  // Laufband unter dem Titel
  $('lauf').innerHTML = Array.from({ length: 40 }, (_, i) => {
    const c = i >> 1,
      r = i % 2,
      x = { 1: -4, 4: 1, 7: 3, 10: -2, 13: 5, 16: -1, 18: 4 }[i % 20];
    return `<i${(c + r) % 2 ? ' class="d"' : ''}>${x ? figurSvg(Math.abs(x), x < 0 ? 1 : 0) : ''}</i>`;
  }).join('');
}
