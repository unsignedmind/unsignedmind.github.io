import { $ } from '../../lib/dom.js';
import { heute } from '../../lib/zeit.js';
import * as engine from '../../engine/index.js';
import { L, MODI } from '../../i18n/sprache.js';
import { partieLaeuft, state } from '../../state/zustand.js';
import { beschreibe } from '../../ui/beschriftung.js';
import { figurSvg, miniBrett } from '../../ui/figuren.js';
import { registriereRoute } from '../../router.js';
import { geloest } from '../raetsel/raetsel.js';
import { zeigeKonto } from '../shop/shop.js';

export function zeigeMenue() {
  const l = partieLaeuft(),
    { o, g } = state.partie;
  $('mliste').innerHTML =
    (l
      ? `<button class="karte2 gelb" data-geh="partie"><span><b>${L('Weiterspielen', 'Continue')}</b><small>${MODI[o.art][0]}<br>${beschreibe(o)}</small></span>${miniBrett(g.f.n, g.blind && engine.setzen(g) ? {} : Object.fromEntries(g.b.map((x, i) => [i, x]).filter(([, x]) => x)))}</button>`
      : '') +
    `<button class="karte2${l ? '' : ' gelb'}" id="sofort"><span><b>${L('Sofort spielen', 'Quick play')}</b><small>${MODI[o.art][0]}<br>${beschreibe(o)}</small></span>${figurSvg(5, 0)}</button>`;
  zeigeOffene();
  zeigeKonto();
}

// Heute noch offene Rätsel als Zahl in der Leiste
function zeigeOffene() {
  const offen = 3 - geloest(heute());
  $('offen').textContent = offen || '';
  $('offen').hidden = !offen;
}

export function initMenue() {
  registriereRoute('menue', { betrete: zeigeMenue });
  zeigeOffene();
  // Laufband unter dem Titel
  $('lauf').innerHTML = Array.from({ length: 40 }, (_, i) => {
    const c = i >> 1,
      r = i % 2,
      x = { 1: -4, 4: 1, 7: 3, 10: -2, 13: 5, 16: -1, 18: 4 }[i % 20];
    return `<i${(c + r) % 2 ? ' class="d"' : ''}>${x ? figurSvg(Math.abs(x), x < 0 ? 1 : 0) : ''}</i>`;
  }).join('');
}
