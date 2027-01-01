// Sprüche der Bots: was gerade passiert ist, bestimmt, welcher neben dem Gesicht in der Leiste erscheint
import { $ } from '../../lib/dom.js';
import { mische } from '../../lib/zufall.js';
import * as engine from '../../engine/index.js';
import { botVon } from '../../data/bots.js';
import { SPRUECHE } from '../../data/sprueche.js';
import { L } from '../../i18n/sprache.js';
import { spruecheAn, state } from '../../state/zustand.js';
import { spieleStimme } from '../../ui/ton.js';

const DAUER = 4500; // ms, danach sind Name und Figurenzahl wieder zu sehen

// Was der Bot zu seinem letzten Zug zu sagen hat, null wenn nichts. Der letzte Eintrag in hist ist die Stellung vor dem Zug.
export function ereignis({ g, hist, letzt }) {
  const e = engine.ende(g);
  if (e) return ['sieg', 'niederlage', 'remis'][e.sieger < 0 ? 2 : 1 - e.sieger];
  if (!hist.length) return 'beginn';
  const vor = hist.at(-1),
    davor = hist.at(-2);
  if (vor.g.turn !== 1 || engine.setzen(vor.g) || !letzt) return null;
  if (letzt.t === 1 && Math.abs(g.b[letzt.to]) === 5) return 'dame';
  if (vor.g.b[letzt.to]) {
    const weg = engine.weglauf(vor.g, letzt);
    return weg && engine.raender(g.f.n, letzt.from, weg).length ? 'rand' : 'schlaegt';
  }
  return davor && vor.weg[1].length > davor.weg[1].length ? 'verlust' : 'ruhig';
}

// Zieht aus einem gemischten Stapel, damit sich ein Spruch erst wiederholt, wenn alle dran waren
const stapel = {};
export function waehleSpruch(name, was) {
  const s = (stapel[name + was] ??= { rest: [], zuletzt: null });
  if (!s.rest.length) {
    s.rest = mische(SPRUECHE[name][was].slice());
    if (s.rest.length > 1 && s.rest.at(-1) === s.zuletzt) s.rest.reverse();
  }
  return (s.zuletzt = s.rest.pop());
}

let uhr = 0;
export function schweig() {
  clearTimeout(uhr);
  $('spruch').hidden = true;
}

// Nach jedem Zug und am Ende der Partie aufrufen, nie beim Zeichnen: Das geschieht auch ohne neuen Zug.
export function sprich() {
  const { partie } = state,
    bot = botVon(partie.o);
  if (!bot || !spruecheAn() || state.bildschirm !== 'partie') return;
  const was = ereignis(partie);
  if (!was) return;
  schweig();
  $('spruch').querySelector('span').textContent = L(...waehleSpruch(bot.name, was));
  $('spruch').hidden = false;
  spieleStimme(bot.name, was);
  // Am Ende bleibt das letzte Wort stehen
  if (!engine.ende(partie.g)) uhr = setTimeout(schweig, DAUER);
}
