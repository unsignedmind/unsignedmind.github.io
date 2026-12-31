import { $ } from '../lib/dom.js';
import * as engine from '../engine/index.js';
import { L, NAME } from '../i18n/sprache.js';
import { koordAn, state } from '../state/zustand.js';
import { tippeFeld } from './ansicht.js';
import { figurSvg } from './figuren.js';

const KEINE = new Set();

// Brett: Felder plus blasser Rahmen mit der jeweils gegenüberliegenden Seite
let zellen = [];
let brettKey = ''; // was gerade aufgebaut ist: Brett, Zoom, Koordinaten
let brettZoom = '';

const WEIT = 3; // so viele Felder jenseits des Randes zeigt die Übersicht

// So stark vergrößert zeigt die Übersicht denselben Ausschnitt wie die Nahansicht mit ihren halben Randfeldern
export const nahFaktor = (n) => (n + 2 * WEIT) / (n + 1);

function baueBrett(f, weit) {
  const ko = koordAn(),
    key = f.k + (weit ? 'w' : '') + (ko ? 'k' : '');
  if (key === brettKey) return;
  const gleich = brettZoom === f.k + !weit;
  brettKey = key;
  brettZoom = f.k + weit;
  const n = f.n,
    u = weit ? WEIT : 1;
  $('brett').replaceChildren();
  $('brett').className =
    'n' + n + (weit ? ' weit' : '') + (gleich ? (weit ? ' raus' : ' rein') : '');
  zellen = [];
  $('brett').style.gridTemplate = weit
    ? `repeat(${n + 2 * u},minmax(0,1fr))/repeat(${n + 2 * u},minmax(0,1fr))`
    : `.5fr repeat(${n},minmax(0,1fr)) .5fr/.5fr repeat(${n},minmax(0,1fr)) .5fr`;
  for (let r = -u; r < n + u; r++)
    for (let c = -u; c < n + u; c++) {
      const rand = r < 0 || r >= n || c < 0 || c >= n,
        y = (r + n) % n,
        x = (c + n) % n,
        s = y * n + x;
      const el = document.createElement(rand ? 'div' : 'button');
      const grund =
        'f' +
        ((x + y) % 2 ? ' d' : '') +
        (f.l.includes(s) ? ' loch' : f.p.includes(s) ? ' portal' : '') +
        (!rand
          ? ''
          : weit
            ? ' g ganz'
            : ' g' + (r < 0 ? ' o' : r >= n ? ' u' : '') + (c < 0 ? ' l' : c >= n ? ' r' : ''));
      if (rand) el.setAttribute('aria-hidden', 'true');
      else el.type = 'button';
      el.innerHTML = '<div class="in"></div>';
      el.style.gridArea = r + u + 1 + '/' + (c + u + 1);
      el.addEventListener('click', () => tippeFeld(s));
      $('brett').append(el);
      zellen.push({ el, s, rand, grund, html: '', ort: r + ',' + c });
    }
  if (ko)
    for (let i = 0; i < n; i++)
      for (const [t, a, art] of [
        [n - i, `${i + u + 1}/${u}`, 'zeile'],
        ['abcdefg'[i], `${n + u + 1}/${i + u + 1}`, 'spalte'],
      ]) {
        const e = document.createElement('span');
        e.className = 'ko ' + art;
        e.textContent = t;
        e.style.gridArea = a;
        e.setAttribute('aria-hidden', 'true');
        $('brett').append(e);
      }
  if (weit) {
    const i = document.createElement('i');
    i.className = 'innen';
    i.style.gridArea = `${u + 1}/${u + 1}/span ${n}/span ${n}`;
    $('brett').append(i);
  }
}

// Zeichnet eine Stellung samt Markierungen, unabhängig davon, ob Partie, Rückblick oder Rätsel
export function maleBrett(g, o) {
  baueBrett(g.f, !!o.weit);
  const n = g.f.n,
    ziel = o.ziel || KEINE,
    droht = o.droht || KEINE,
    gegner = o.probe ?? gegnerfelder(g, o.blick ?? null),
    l = o.letzt,
    a = state.animation;
  // In der Übersicht zeigt der Bereich außen nur den direkten Weg der betrachteten Figur, sonst stünde jede Markierung mehrfach da
  const von = o.probe ? o.probe.feld : (o.blick ?? o.wahl ?? null),
    weg = o.weit && von !== null ? new Set(engine.wege(g, von).map((w) => w.join())) : KEINE;
  for (const z of zellen) {
    let x = g.b[z.s];
    if (x && o.versteckt === (x < 0 ? 1 : 0)) x = 0;
    let k = z.grund;
    if (o.weit && z.rand) {
      if (weg.has(z.ort)) {
        if (ziel.has(z.s)) k += ' ziel' + (x ? ' voll' : '');
        else if (gegner.zug.has(z.s)) k += ' gzug';
        else if (
          gegner.schlag.has(z.s) ||
          gegner.deckt?.has(z.s) ||
          (g.f.p.includes(z.s) && (o.probe || o.blick !== null))
        )
          k += ' reich';
        if (o.probe && gegner.schlag.has(z.s) && x) k += ' trifft';
      }
      const h = x ? figurSvg(Math.abs(x), x < 0 ? 1 : 0) : '';
      if (h !== z.html) {
        z.el.firstChild.innerHTML = h;
        z.html = h;
      }
      z.el.className = k;
      continue;
    }
    if (l && (l.to === z.s || l.from === z.s)) k += ' letzt';
    if (o.rat && !z.rand) {
      if (o.rat.from === z.s) k += ' rat';
      if (o.rat.to === z.s) k += ' rat nach';
    }
    if (o.statt?.includes(z.s) && !z.rand) k += ' statt';
    if (o.wahl === z.s) k += ' wahl';
    if (ziel.has(z.s)) k += ' ziel' + (x ? ' voll' : '');
    if (o.blick === z.s) k += ' blick';
    else if (gegner.schlag.has(z.s)) k += ' reich';
    else if (gegner.zug.has(z.s)) k += ' gzug';
    else if (gegner.deckt?.has(z.s)) k += ' reich';
    if (o.probe) {
      if (gegner.schlag.has(z.s) && x) k += ' trifft';
      if (o.probe.feld === z.s) k += ' probe';
    }
    if (droht.has(z.s) && !z.rand) k += ' droht';
    if (a && a.to === z.s && !z.rand) k += (a.d ? ' zieht' : ' neu') + (a.lang ? ' lang' : '');
    const h =
      (x ? figurSvg(Math.abs(x), x < 0 ? 1 : 0) : '') +
      (a && a.opfer && a.to === z.s && !z.rand
        ? figurSvg(Math.abs(a.opfer), a.opfer < 0 ? 1 : 0).replace('class="fig', 'class="fig opfer')
        : '');
    if (h !== z.html || (a && a.to === z.s)) {
      z.el.firstChild.innerHTML = h;
      z.html = h;
    }
    if (a && a.d && a.to === z.s) {
      z.el.style.setProperty('--x', -a.d[1] * 116 + '%');
      z.el.style.setProperty('--y', -a.d[0] * 116 + '%');
    }
    z.el.className = k;
    if (!z.rand)
      z.el.setAttribute(
        'aria-label',
        'abcdefg'[z.s % n] +
          (n - ((z.s / n) | 0)) +
          ', ' +
          (g.f.l.includes(z.s)
            ? L('Loch', 'hole')
            : (g.f.p.includes(z.s) ? 'Portal, ' : '') +
              (x
                ? NAME[Math.abs(x)] + (x < 0 ? L(' dunkel', ' dark') : L(' hell', ' light'))
                : L('leer', 'empty'))) +
          (ziel.has(z.s) ? L(', mögliches Ziel', ', possible target') : '') +
          (droht.has(z.s) ? L(', bedroht', ', threatened') : '') +
          (gegner.schlag.has(z.s) || gegner.zug.has(z.s)
            ? o.probe
              ? L(', für deine Figur erreichbar', ', within reach of your piece')
              : L(
                  ', für die gegnerische Figur erreichbar',
                  ", within reach of the opponent's piece",
                )
            : gegner.deckt?.has(z.s)
              ? L(', gedeckt', ', protected')
              : '') +
          (o.probe?.feld === z.s
            ? L(', Vorschau, nochmal tippen zum Setzen', ', preview, tap again to place')
            : ''),
      );
  }
  state.animation = null;
}

// Felder einer gegnerischen Figur: schlag = dort kann sie schlagen, zug = nur ziehen (Bauer geradeaus)
function gegnerfelder(g, s) {
  const schlag = new Set(),
    zug = new Set();
  if (s !== null) {
    engine.ziele(g, s, (z) => {
      if (z !== s) schlag.add(z);
    }); // auch eigene Figuren: dort könnte sie zurückschlagen
    if (g.b[s] === -1) {
      const v = engine.vor(g, s);
      if (v >= 0 && !g.b[v]) zug.add(v);
    }
  }
  return { schlag, zug };
}
