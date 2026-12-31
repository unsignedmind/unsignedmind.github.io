// Untere Leiste und die fünf Bereiche dahinter. Sie liegen nebeneinander auf einer Bahn, das Wischen zur Seite übernimmt
// Embla. Es legt sich zu Beginn auf eine Richtung fest, senkrecht scrollt der Browser jeden Bereich selbst.
import EmblaCarousel from '../lib/embla-carousel.js';
import { $ } from '../lib/dom.js';

const TABS = ['menue', 'raetsel', 'shop', 'profil', 'einstellungen'];

export const istTab = (route) => TABS.includes(route);

let bahn; // Embla
let offen = 0; // Nummer des offenen Bereichs

// p ist die Stelle auf der Bahn, beim Wischen auch zwischen zwei Bereichen
function markiere(p) {
  $('nav').style.setProperty('--p', p);
  for (const b of $('nav').querySelectorAll('button')) {
    if (b.dataset.tab === TABS[Math.round(p)]) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
}

// Hebt den Bereich in der Leiste hervor, ohne Bereich verschwindet sie
export function zeigeNav(tab) {
  $('nav').hidden = !tab;
  document.body.classList.toggle('mitnav', !!tab);
  if (tab && $('tabs').hidden) markiere(TABS.indexOf(tab)); // sonst folgt sie der Bahn
}

export function zeigeTab(route, weich) {
  offen = TABS.indexOf(route);
  // Die Nachbarn sind nicht zu sehen und sollen auch keinen Fokus bekommen
  TABS.forEach((tab, i) => ($('s-' + tab).inert = i !== offen));
  if (weich) bahn.scrollTo(offen, matchMedia('(prefers-reduced-motion: reduce)').matches);
  else {
    bahn.reInit({ startIndex: offen }); // war ausgeblendet und hatte keine Breite
    markiere(offen);
  }
}

export function initTabs(wechsle) {
  const sichtbar = () => !$('tabs').hidden;
  bahn = EmblaCarousel($('tabs'), {
    align: 'start',
    containScroll: false,
    watchFocus: false,
    watchResize: sichtbar,
    watchSlides: false,
  });
  bahn.on('scroll', () => {
    if (!sichtbar()) return;
    const p = bahn.scrollProgress() * (TABS.length - 1);
    markiere(Math.min(TABS.length - 1, Math.max(0, p)));
  });
  bahn.on('select', () => {
    const neu = bahn.selectedScrollSnap();
    if (sichtbar() && neu !== offen) wechsle(TABS[neu]);
  });
}
