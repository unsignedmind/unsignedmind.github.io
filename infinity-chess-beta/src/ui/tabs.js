// Untere Leiste und die vier Bereiche dahinter. Sie liegen nebeneinander auf einer Bahn, die sich verschiebt.
// Senkrecht scrollt der Browser jeden Bereich selbst, nur das Wischen zur Seite läuft hier: Liegen zwei scrollbare
// Bereiche ineinander, lässt sich der innere auf dem iPhone nicht scrollen.
import { $ } from '../lib/dom.js';

const TABS = ['menue', 'raetsel', 'profil', 'einstellungen'];

export const istTab = (route) => TABS.includes(route);

let offen = 0; // Nummer des offenen Bereichs
let wisch = null; // {id, x, y, breite, seitlich, letztesX, letzteZeit, tempo}
let gewischt = 0; // Zeitpunkt des letzten Wischens

// p ist die Stelle auf der Bahn, beim Wischen auch zwischen zwei Bereichen
function setze(p) {
  $('bahn').style.transform = `translate3d(${-100 * p}%, 0, 0)`;
  markiere(p);
}

function markiere(p) {
  $('nav').style.setProperty('--p', p);
  for (const b of $('nav').querySelectorAll('button')) {
    if (b.dataset.tab === TABS[Math.round(p)]) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
}

const gleite = (an) => {
  for (const id of ['bahn', 'nav']) $(id).classList.toggle('gleitet', an);
};

// Hebt den Bereich in der Leiste hervor, ohne Bereich verschwindet sie
export function zeigeNav(tab) {
  $('nav').hidden = !tab;
  document.body.classList.toggle('mitnav', !!tab);
  if (tab) markiere(TABS.indexOf(tab));
}

export function zeigeTab(route, weich) {
  offen = TABS.indexOf(route);
  gleite(weich);
  // Die Nachbarn sind nicht zu sehen und sollen auch keinen Fokus bekommen
  TABS.forEach((tab, i) => ($('s-' + tab).inert = i !== offen));
  setze(offen);
}

function beginne(e) {
  if (e.pointerType === 'mouse' || !e.isPrimary) return;
  wisch = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    breite: $('tabs').clientWidth,
    seitlich: false,
    letztesX: e.clientX,
    letzteZeit: e.timeStamp,
    tempo: 0,
  };
}

function bewege(e) {
  if (e.pointerId !== wisch?.id) return;
  const dx = e.clientX - wisch.x,
    dy = e.clientY - wisch.y;
  if (!wisch.seitlich) {
    if (Math.hypot(dx, dy) < 8) return;
    if (Math.abs(dx) <= Math.abs(dy)) return (wisch = null); // senkrecht, das macht der Browser
    wisch.seitlich = true;
    gleite(false);
  }
  const dt = e.timeStamp - wisch.letzteZeit;
  if (dt > 0) wisch.tempo = (e.clientX - wisch.letztesX) / dt;
  wisch.letztesX = e.clientX;
  wisch.letzteZeit = e.timeStamp;
  const p = offen - dx / wisch.breite,
    rand = Math.min(TABS.length - 1, Math.max(0, p));
  setze(rand + (p - rand) * 0.25); // hinter dem ersten und letzten Bereich gibt die Bahn nur etwas nach
}

// Liefert den Bereich, auf dem die Bahn einrasten soll
function ziel(e) {
  const dx = e.clientX - wisch.x,
    tempo = e.timeStamp - wisch.letzteZeit > 100 ? 0 : wisch.tempo, // vor dem Loslassen angehalten
    schnell = Math.abs(tempo) > 0.3;
  if (schnell ? tempo * dx <= 0 : Math.abs(dx) < wisch.breite * 0.3) return offen;
  return Math.min(TABS.length - 1, Math.max(0, offen - Math.sign(dx)));
}

export function initTabs(wechsle) {
  const el = $('tabs');
  el.addEventListener('pointerdown', beginne);
  el.addEventListener('pointermove', bewege);
  const beende = (e) => {
    if (e.pointerId !== wisch?.id) return;
    const { seitlich } = wisch,
      neu = seitlich && e.type === 'pointerup' ? ziel(e) : offen;
    wisch = null;
    if (!seitlich) return;
    gewischt = e.timeStamp;
    if (neu === offen) zeigeTab(TABS[offen], true);
    else wechsle(TABS[neu]);
  };
  el.addEventListener('pointerup', beende);
  el.addEventListener('pointercancel', beende);
  // Endet das Wischen auf einem Knopf, war er nicht gemeint
  el.addEventListener(
    'click',
    (e) => {
      if (!gewischt || e.timeStamp - gewischt > 80) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
}
