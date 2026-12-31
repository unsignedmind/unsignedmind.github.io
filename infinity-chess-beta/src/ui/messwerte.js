// Nur in der Beta: Höhen in den Einstellungen anzeigen, um die Lücke unter der Leiste auf dem iPhone zu klären.
// Vor der Veröffentlichung des neuen Menüs entfernen.
import { $ } from '../lib/dom.js';

const hoehe = (css) => {
  const el = document.createElement('div');
  el.style.cssText = `position:absolute;visibility:hidden;width:0;height:${css}`;
  document.body.append(el);
  const h = Math.round(el.getBoundingClientRect().height);
  el.remove();
  return h;
};

export function initMesswerte() {
  if (!location.pathname.includes('-beta/')) return;
  const zeile = document.createElement('p');
  zeile.className = 'leise';
  $('upd').append(zeile);
  const miss = () => {
    zeile.textContent = `Messwerte: Bildschirm ${screen.height}, Seite ${innerHeight}, vh ${hoehe('100vh')}, dvh ${hoehe('100dvh')}, oben ${hoehe('env(safe-area-inset-top, 0px)')}, unten ${hoehe('env(safe-area-inset-bottom, 0px)')}, Leiste ${Math.round($('nav').getBoundingClientRect().bottom)}, Start ${$('s-menue').clientHeight}/${$('s-menue').scrollHeight} bei ${Math.round($('s-menue').scrollTop)}, App ${matchMedia('(display-mode: standalone)').matches ? 'ja' : 'nein'}`;
  };
  miss();
  addEventListener('resize', miss);
  $('nav').addEventListener('click', () => setTimeout(miss, 500));
}
