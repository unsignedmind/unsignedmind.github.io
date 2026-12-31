// Kronen nach einer Partie, unter dem Brett
import { $ } from '../../lib/dom.js';
import { L } from '../../i18n/sprache.js';
import { state } from '../../state/zustand.js';
import { muenze } from '../../ui/muenze.js';
import { oeffneVonPartie } from '../../router.js';
import { kontostand } from '../shop/konto.js';

const HALB = () => ({
  remis: L('Remis, die Hälfte', 'Draw, half'),
  coach: L('Mit Coach, die Hälfte', 'With coach, half'),
  viele: L('Schon viele Siege heute, die Hälfte', 'Many wins today, half'),
});

// Liefert, ob es etwas zu sehen gibt
export function zeigeLohn(sichtbar) {
  const k = state.partie.kronen;
  const an = sichtbar && !!k;
  $('lohn').hidden = !an;
  if (!an) return false;
  const zeilen = [
    [
      k.ausgang === 's'
        ? L(`Sieg gegen Bot ${k.elo}`, `Win against bot ${k.elo}`)
        : L(`Partie gegen Bot ${k.elo}`, `Game against bot ${k.elo}`),
      k.grund,
    ],
    k.wertung && [L('Gewertete Partie', 'Rated game'), k.wertung],
    k.halb && [HALB()[k.halb], '−' + k.abzug],
    k.erster && [L('Erster Sieg heute', 'First win today'), k.erster],
  ].filter(Boolean);
  $('lohntext').innerHTML =
    `<div>${muenze()}<b>+${k.summe} ${L('Kronen', 'crowns')}</b><span>${kontostand()} ${L('gesamt', 'total')}</span></div>` +
    `<dl>${zeilen.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  return true;
}

export function initLohn() {
  $('zumshop').onclick = () => oeffneVonPartie('shop');
}
