// Untere Leiste und die vier Bereiche dahinter. Sie liegen nebeneinander in einem Container, der einrastet,
// dadurch folgt das Wischen dem Finger.
import { $ } from '../lib/dom.js';

const TABS = ['menue', 'raetsel', 'profil', 'einstellungen'];

export const istTab = (route) => TABS.includes(route);

const stelle = () => $('tabs').scrollLeft / ($('tabs').clientWidth || 1);

export const aktiverTab = () => TABS[Math.min(TABS.length - 1, Math.round(stelle()))];

// Hebt den Bereich in der Leiste hervor, ohne Bereich verschwindet sie
export function zeigeNav(tab) {
  $('nav').hidden = !tab;
  document.body.classList.toggle('mitnav', !!tab);
  if (tab) markiere(TABS.indexOf(tab));
}

function markiere(p) {
  $('nav').style.setProperty('--p', p);
  for (const b of $('nav').querySelectorAll('button')) {
    if (b.dataset.tab === TABS[Math.round(p)]) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
}

export function zeigeTab(route, weich) {
  const el = $('tabs');
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const left = TABS.indexOf(route) * el.clientWidth;
  if (Math.abs(el.scrollLeft - left) > 1)
    el.scrollTo({ left, behavior: weich && !ruhig ? 'smooth' : 'instant' });
  markiere(stelle());
}

let breite = 0;
new ResizeObserver(() => {
  const el = $('tabs');
  if (!el.clientWidth || el.clientWidth === breite) return;
  breite = el.clientWidth;
  const i = TABS.indexOf(location.hash.slice(1));
  if (i >= 0) el.scrollTo({ left: i * breite, behavior: 'instant' });
}).observe($('tabs'));

let takt;
$('tabs').addEventListener(
  'scroll',
  (e) => {
    if (e.target !== $('tabs')) return;
    markiere(stelle());
    // Ältere Safari-Versionen kennen scrollend nicht
    if ('onscrollend' in window) return;
    clearTimeout(takt);
    takt = setTimeout(() => $('tabs').dispatchEvent(new Event('scrollend')), 140);
  },
  { passive: true },
);
