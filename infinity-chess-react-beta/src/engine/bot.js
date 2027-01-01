import { mische } from '../lib/zufall.js';
import { bewerte } from './bewertung.js';
import { aktiviereFeld, FREI, N, NN, zone } from './brett.js';
import { ARTEN, KOMP, SATZ, WIN } from './konstanten.js';
import { erzeugeZuege, fuehreAus, kopie, leereHaende, nimmZurueck, setzen } from './regeln.js';
import {
  bewerteZug,
  bisFristende,
  ruhesuche,
  setzeFrist,
  sortiere,
  ZEIT_ABGELAUFEN,
} from './suche.js';

// Ganze Zahlen der Stärke. rausch: Fehler der Einschätzung, tiefe: Vorausschau in Halbzügen nach dem eigenen Zug.
const GRADE = [
  { zufall: 0.4, rausch: 100, tiefe: -1 }, // sieht nur das Brett direkt nach dem eigenen Zug und zieht oft irgendwas
  { zufall: 0, rausch: 140, tiefe: 0 },
  { zufall: 0, rausch: 14, tiefe: 1 },
  { zufall: 0, rausch: 0, tiefe: 2 },
  { zufall: 0, rausch: 0, tiefe: 3 },
  { zufall: 0, rausch: 0, tiefe: 30 }, // so tief, wie die Zeit reicht
];

// staerke von 0 bis STAERKE.voll. Dazwischen entscheidet bei jedem Zug das Los zwischen den beiden Nachbarn.
// Ergebnis: Zug, w = Bewertung für die Seite am Zug
export function bot(g0, staerke, ms = 1100) {
  aktiviereFeld(g0.f);
  const g = kopie(g0);
  if (g.blind && setzen(g)) return verdeckt(g, staerke)[0];
  let zs = mische(erzeugeZuege(g));
  if (zs.length === 1) return zs[0];
  const { zufall, rausch, tiefe } = GRADE[Math.floor(staerke) + (Math.random() < staerke % 1)];
  if (Math.random() < zufall) return zs[0];
  const verrausche = (v) => v + (Math.random() - 0.5) * 2 * rausch;
  if (tiefe < 0) {
    let top = null,
      al = -Infinity;
    const p = g.turn;
    for (const m of zs) {
      const u = fuehreAus(g, m),
        v = verrausche((g.turn === p ? 1 : -1) * bewerte(g));
      nimmZurueck(g, m, u);
      if (v > al) {
        al = v;
        top = m;
      }
    }
    return top;
  }
  setzeFrist(ms);
  let best = sortiere(g, zs)[0];
  bisFristende(() => {
    for (let d = 0; d <= tiefe; d++) {
      let al = -Infinity,
        top = null;
      for (const m of zs) {
        const v = verrausche(bewerteZug(g, m, d, rausch ? -Infinity : al, Infinity, 1));
        if (v > al) {
          al = v;
          top = m;
        }
      }
      best = top;
      best.w = al;
      best.d = d;
      zs = [top, ...zs.filter((m) => m !== top)];
      if (Math.abs(al) > WIN - 100) break;
    }
  });
  return best;
}

// So viele eigene Aufstellungen vergleicht der Bot im Blind-Modus je ganzer Stärke
const VERSUCHE = [1, 6, 25, 45, 65, 90];

// Blind aufstellen, ohne den Gegner zu sehen: viele eigene Aufstellungen gegen zufällige fremde vergleichen
export function verdeckt(g0, staerke) {
  aktiviereFeld(g0.f);
  const g = kopie(g0),
    p = g.turn,
    q = 1 - p,
    sg = p ? -1 : 1;
  for (let s = 0; s < NN; s++) if (g.b[s] * sg < 0) g.b[s] = 0;
  const zufall = (b, h, p) => {
    const ok = zone(p),
      m = [],
      pl = mische([...Array(NN).keys()].filter((s) => !b[s] && FREI[s] && ok(s)));
    for (const t of ARTEN)
      for (let i = 0; i < h[t]; i++) {
        const s = pl.pop();
        b[s] = t * (p ? -1 : 1);
        m.push({ from: -1, to: s, t });
      }
    return m;
  };
  const voll = SATZ[N].slice();
  if (g.start !== q) voll[1] += KOMP.blind[N];
  const feinde = Array.from({ length: 14 }, () => {
    const b = Array(NN).fill(0);
    zufall(b, voll, q);
    return b;
  });
  let best = null,
    al = -Infinity;
  const unten = Math.floor(staerke),
    oben = Math.ceil(staerke);
  const K = Math.round(VERSUCHE[unten] + (VERSUCHE[oben] - VERSUCHE[unten]) * (staerke % 1));
  setzeFrist(1100);
  const leer = leereHaende();
  for (let i = 0; i < K; i++) {
    const b = g.b.slice(),
      m = zufall(b, g.hand[p], p);
    let w = 0;
    try {
      for (const f of feinde)
        w +=
          Math.max(
            -900,
            Math.min(
              900,
              ruhesuche(
                { ...g, hand: leer, turn: g.start, b: b.map((x, s) => x || f[s]) },
                -Infinity,
                Infinity,
                0,
                3,
              ),
            ),
          ) * (g.start === p ? 1 : -1);
    } catch (e) {
      if (e !== ZEIT_ABGELAUFEN) throw e;
      if (best) break;
    }
    if (w > al) {
      al = w;
      best = m;
    }
  }
  return mische(best);
}
