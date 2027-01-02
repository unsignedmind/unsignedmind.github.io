// Sprüche der Bots: was gerade passiert ist, bestimmt, welcher neben dem Gesicht in der Leiste erscheint
import { botVon } from '../../data/bots.js';
import { SPRUECHE, type Ereignis } from '../../data/sprueche.js';
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import { mische } from '../../lib/zufall.js';
import { spruecheAn } from '../../state/abfragen.ts';
import { partieLager, vorliebenLager } from '../../state/partie.ts';
import { routeLager } from '../../state/route.ts';
import { tischLager } from '../../state/tisch.ts';
import type { Partie } from '../../state/typen.ts';

const DAUER = 4500; // ms, danach sind Name und Figurenzahl wieder zu sehen

// Was der Bot zu seinem letzten Zug zu sagen hat, null wenn nichts. Der letzte Eintrag in hist ist die Stellung vor dem Zug.
export function ereignis({
  g,
  hist,
  letzt,
}: Pick<Partie, 'g' | 'hist' | 'letzt'>): Ereignis | null {
  const e = engine.ende(g);
  if (e) return e.sieger < 0 ? 'remis' : e.sieger ? 'sieg' : 'niederlage';
  const vor = hist.at(-1);
  if (!vor) return 'beginn';
  const davor = hist.at(-2);
  if (vor.g.turn !== 1 || engine.setzen(vor.g) || !letzt) return null;
  if (letzt.t === 1 && Math.abs(g.b[letzt.to]) === 5) return 'dame';
  if (vor.g.b[letzt.to]) {
    const weg = engine.weglauf(vor.g, letzt);
    return weg && engine.raender(g.f.n, letzt.from, weg).length ? 'rand' : 'schlaegt';
  }
  return davor && vor.weg[1].length > davor.weg[1].length ? 'verlust' : 'ruhig';
}

// Zieht aus einem gemischten Stapel, damit sich ein Spruch erst wiederholt, wenn alle dran waren
type Spruch = readonly [de: string, en: string];
const stapel = new Map<string, { rest: Spruch[]; zuletzt?: Spruch }>();
export function waehleSpruch(name: string, was: Ereignis): Spruch {
  const s = stapel.get(name + was) ?? { rest: [] };
  stapel.set(name + was, s);
  if (!s.rest.length) {
    s.rest = mische([...SPRUECHE[name][was]]);
    if (s.rest.length > 1 && s.rest.at(-1) === s.zuletzt) s.rest.reverse();
  }
  const spruch = s.rest.pop() ?? SPRUECHE[name][was][0];
  s.zuletzt = spruch;
  return spruch;
}

let uhr: ReturnType<typeof setTimeout> | undefined;
export function schweig(): void {
  clearTimeout(uhr);
  tischLager.setze({ spruch: null });
}

// Nach jedem Zug und am Ende der Partie aufrufen
export function sprich(): void {
  const { partie } = partieLager.lies();
  const bot = botVon(partie.o);
  if (!bot || !spruecheAn(vorliebenLager.lies().v) || routeLager.lies().route !== 'partie') return;
  const was = ereignis(partie);
  if (!was) return;
  schweig();
  tischLager.setze({ spruch: L(...waehleSpruch(bot.name, was)) });
  // Am Ende bleibt das letzte Wort stehen
  if (!engine.ende(partie.g)) uhr = setTimeout(schweig, DAUER);
}
