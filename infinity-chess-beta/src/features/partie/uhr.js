import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { istBot, state } from '../../state/zustand.js';
import { spiele } from '../../ui/ton.js';

// Zeitlimit: läuft nur, wenn ein Mensch am Zug ist und nichts davor liegt.
// Was nach Ablauf geschieht, geben die Aufrufer als Funktion mit.
let uhr = null;
let restMs = 0;
let tick = 0;

const KNAPP = 3000; // ab hier ist die Uhr rot und tickt
let getickt = null; // Sekunde, zu der es zuletzt getickt hat

// Vorbereitung: 5 Sekunden aufs fertige Brett schauen, gilt für beide Seiten, gezogen wird erst danach
const VORMS = 5000;
let vorTakt = null;
let vorTick = 0;

// Beim Aufstellen läuft die Zeit erst, wenn die erste eigene Figur steht (zu zweit offen: die erste überhaupt)
export function wartet() {
  const g = state.partie.g;
  if (!state.partie.o.zeit || !engine.setzen(g) || istBot()) return false;
  return state.partie.o.sp === 1 || g.blind
    ? !engine.zahl(g, g.turn)
    : !engine.zahl(g, 0) && !engine.zahl(g, 1);
}

const pause = () =>
  state.bildschirm !== 'partie' ||
  document.hidden ||
  $('opt').open ||
  $('frage').open ||
  $('neues').open ||
  state.partie.decke;

export function vorbereiten(danach) {
  state.vorbereitung = VORMS;
  vorTick = Date.now();
  clearInterval(vorTakt);
  vorTakt = setInterval(() => {
    const j = Date.now(),
      d = j - vorTick;
    vorTick = j;
    if (pause()) return;
    state.vorbereitung -= d;
    if (state.vorbereitung > 0) return zeigeVor();
    vorAus();
    danach();
  }, 100);
}

export function vorAus() {
  clearInterval(vorTakt);
  vorTakt = null;
  state.vorbereitung = null;
}

export function zeigeVor() {
  const i = $('vorb').querySelector('i');
  i.textContent = Math.ceil(state.vorbereitung / 1000);
  i.style.setProperty('--p', (state.vorbereitung / VORMS) * 100 + '%');
}

export function uhrAn(beiAblauf) {
  if (!state.partie.o.zeit) return;
  if (wartet()) return uhrAus();
  restMs = state.partie.o.zeit * 1000;
  tick = Date.now();
  getickt = null;
  if (!uhr) uhr = setInterval(() => uhrTick(beiAblauf), 200);
  zeigeUhr();
}

export function uhrAus() {
  clearInterval(uhr);
  uhr = null;
  zeigeUhr();
}

function uhrTick(beiAblauf) {
  const j = Date.now(),
    d = j - tick;
  tick = j;
  if (pause()) return;
  restMs -= d;
  zeigeUhr();
  if (restMs <= 0) {
    uhrAus();
    return beiAblauf();
  }
  const sek = Math.ceil(restMs / 1000);
  if (restMs <= KNAPP && sek !== getickt) {
    getickt = sek;
    spiele('tick');
  }
}

export function zeigeUhr() {
  const u = $('uhr');
  u.hidden =
    !state.partie.o.zeit ||
    state.vorbereitung !== null ||
    !!state.raetsel ||
    !!state.rueckblick ||
    !!engine.ende(state.partie.g);
  if (u.hidden) return;
  const ms = uhr ? Math.max(0, restMs) : state.partie.o.zeit * 1000;
  u.querySelector('b').style.width = ms / state.partie.o.zeit / 10 + '%';
  u.querySelector('span').textContent = Math.ceil(ms / 1000) + ' s';
  u.className = uhr && ms <= KNAPP ? 'knapp' : '';
}
