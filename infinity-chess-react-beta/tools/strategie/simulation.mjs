import { appendFileSync } from 'node:fs';
import * as E from '../../src/engine/index.js';
import { aktiviereFeld, fuerJedesZiel, N, NN } from '../../src/engine/brett.js';
import { erzeugeZuege, fuehreAus, kopie, zahl, setzen } from '../../src/engine/regeln.js';
import { bewerteZug, setzeFrist } from '../../src/engine/suche.js';
import { weglauf } from '../../src/engine/wege.js';
import { mische } from '../../src/lib/zufall.js';
import { zufallsstart } from '../../src/features/partie/zufallsstart.js';
const [aus, sek, ...exps] = process.argv.slice(2);
const V = [0, 1, 2, 2, 2.2, 4];
const vor = (g, p) => g.max[1 - p] - zahl(g, 1 - p) - (g.max[p] - zahl(g, p));
const gedeckt = (g, z, p) => {
  let j = false;
  for (let s = 0; s < NN; s++)
    if (g.b[s] && (g.b[s] < 0 ? 1 : 0) === p && s !== z)
      fuerJedesZiel(g.b, s, (q) => (j ||= q === z));
  return j;
};
const nachbarn = (g, z, p) => {
  let k = 0;
  const r = (z / N) | 0,
    c = z % N;
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      if (a || b) {
        const x = g.b[((r + a + N) % N) * N + ((c + b + N) % N)];
        if (x && (x < 0 ? 1 : 0) === p) k++;
      }
  return k;
};
const RANG = { stark: [0, 1, 2, 2.5, 3, 4], schwach: [0, 4, 3, 2.5, 2, 1] };
const filt = (l, f) => {
  const r = l.filter(f);
  return r.length ? r : l;
};
const art = (r) => ({
  setz: (g, l) => {
    const top = Math.max(...l.map((m) => RANG[r][m.t]));
    return l.filter((m) => RANG[r][m.t] === top);
  },
});
const tief = (g, m) => (g.turn ? N - 1 - ((m.to / N) | 0) : (m.to / N) | 0); // Reihen bis zum gegnerischen Rand
const P = {
  frei: {},
  zufallsetz: { setz: (g, l) => [l[(Math.random() * l.length) | 0]] },
  stark: art('stark'),
  schwach: art('schwach'),
  bauervorn: { setz: (g, l) => filt(l, (m) => m.t > 1 || tief(g, m) <= 1) },
  bauerhinten: { setz: (g, l) => filt(l, (m) => m.t > 1 || tief(g, m) >= N - 2) },
  eng: { bonus: (g, m) => (setzen(g) ? 25 * nachbarn(g, m.to, g.turn) : 0) },
  weit: { bonus: (g, m) => (setzen(g) ? -25 * nachbarn(g, m.to, g.turn) : 0) },
  keinbauer: { zieh: (g, l) => filt(l, (m) => m.t !== 1 || g.b[m.to]) },
  bauerlauf: { bonus: (g, m) => (m.from >= 0 && m.t === 1 && !g.b[m.to] ? 40 : 0) },
  tauschvorn: {
    bonus: (g, m) =>
      m.from >= 0 && g.b[m.to] && vor(g, g.turn) > 0 && gedeckt(g, m.to, 1 - g.turn) ? 120 : 0,
  },
  meidevorn: {
    bonus: (g, m) =>
      m.from >= 0 && g.b[m.to] && vor(g, g.turn) > 0 && gedeckt(g, m.to, 1 - g.turn) ? -120 : 0,
  },
  tauschhinten: {
    bonus: (g, m) =>
      m.from >= 0 && g.b[m.to] && vor(g, g.turn) < 0 && gedeckt(g, m.to, 1 - g.turn) ? 120 : 0,
  },
  meidehinten: {
    bonus: (g, m) =>
      m.from >= 0 && g.b[m.to] && vor(g, g.turn) < 0 && gedeckt(g, m.to, 1 - g.turn) ? -120 : 0,
  },
  schlagimmer: { zieh: (g, l) => filt(l, (m) => m.from >= 0 && g.b[m.to]) },
  gross: {
    zieh: (g, l) => {
      const s = l.filter((m) => m.from >= 0 && g.b[m.to]);
      if (s.length < 2) return l;
      const t = Math.max(...s.map((m) => V[Math.abs(g.b[m.to])]));
      return l.filter((m) => m.from < 0 || !g.b[m.to] || V[Math.abs(g.b[m.to])] === t);
    },
  },
  klein: {
    zieh: (g, l) => {
      const s = l.filter((m) => m.from >= 0 && g.b[m.to]);
      if (s.length < 2) return l;
      const t = Math.min(...s.map((m) => V[Math.abs(g.b[m.to])]));
      return l.filter((m) => m.from < 0 || !g.b[m.to] || V[Math.abs(g.b[m.to])] === t);
    },
  },
  ohnerand: {
    zieh: (g, l) =>
      filt(l, (m) => {
        if (m.from < 0) return true;
        const w = weglauf(g, m);
        if (!w) return true;
        const r = ((m.from / N) | 0) + w[0],
          c = (m.from % N) + w[1];
        return r >= 0 && r < N && c >= 0 && c < N;
      }),
  },
};
function waehle(g, pol, d) {
  const s = setzen(g);
  let l = mische(erzeugeZuege(g));
  if (l[0].from === -2) return l[0];
  if (s && pol.setz) l = pol.setz(g, l);
  if (!s && pol.zieh) l = pol.zieh(g, l);
  if (l.length === 1) return l[0];
  let al = -Infinity,
    top;
  setzeFrist(1e9);
  for (const m of l) {
    const v =
      bewerteZug(g, m, s ? 0 : d, -Infinity, Infinity, 1) +
      (pol.bonus ? pol.bonus(g, m) : 0) +
      Math.random() * 12;
    if (v > al) {
      al = v;
      top = m;
    }
  }
  return top;
}
function partie(g, pol, d, log) {
  aktiviereFeld(g.f);
  let e,
    n = 0,
    erst = -1;
  while (!(e = E.ende(g))) {
    if (!setzen(g)) n++;
    const m = waehle(g, pol[g.turn], d);
    const p = g.turn,
      u = fuehreAus(g, m);
    if (u.cap && erst < 0) erst = p;
    if (log) log(g, p, u, m);
  }
  return { s: e.sieger, grund: e.grund, n, erst };
}
const bis = Date.now() + sek * 1000,
  tot = {};
const add = (k, pkt) => {
  const t = (tot[k] ||= [0, 0]);
  t[0] += pkt;
  t[1]++;
};
for (let i = (Math.random() * exps.length) | 0; Date.now() < bis; i++) {
  const [art, a, b, n, d] = exps[i % exps.length].split(':'),
    key = [art, a, b, n, d].join(':');
  if (art === 'duell' || art === 'start') {
    const st = (Math.random() * 2) | 0,
      g0 = art === 'start' ? zufallsstart(+n, st) : E.neu({ n: +n, start: st });
    for (const sw of [0, 1]) {
      const r = partie(kopie(g0), sw ? [P[b], P[a]] : [P[a], P[b]], +d);
      add(key, r.s < 0 ? 0.5 : r.s === sw ? 1 : 0);
    }
  } else if (art === 'ohne') {
    // Seite p spielt ohne eine Figur der Art a
    const st = (Math.random() * 2) | 0,
      g0 = zufallsstart(+n, st);
    for (const p of [0, 1]) {
      const g = kopie(g0),
        l = g.b.flatMap((x, s) => (x === (p ? -a : +a) ? [s] : []));
      g.b[l[(Math.random() * l.length) | 0]] = 0;
      const r = partie(E.stellung(g.f, g.b, st), [P.frei, P.frei], +d);
      add(key, r.s < 0 ? 0.5 : r.s === p ? 1 : 0);
    }
  } else if (art === 'lauf') {
    // Beobachtung gleich starker Seiten
    const g = zufallsstart(+n, (Math.random() * 2) | 0),
      spur = [],
      start = g.turn;
    const r = partie(g, [P.frei, P.frei], +d, (g) => {
      spur.push(vor(g, 0));
    });
    const w = (p) => (r.s < 0 ? 0.5 : r.s === p ? 1 : 0);
    if (r.erst >= 0) add(key + ':ersterschlag', w(r.erst));
    add(key + ':anziehend', w(start));
    add(key + ':ruhe', r.grund === 'ruhe' ? 1 : 0);
    add(key + ':laenge', r.n);
    add(key + ':remis', r.s < 0 ? 1 : 0);
    const max = {};
    for (let q = 2; q < spur.length; q++) {
      const v = Math.min(spur[q], spur[q - 1]),
        x = Math.max(spur[q], spur[q - 1]);
      if (v > 0) max[v] ??= 0;
      if (x < 0) max[x] ??= 1;
    } // Vorsprung, der die Antwort übersteht
    for (const k in max) add(key + ':vorsprung' + Math.abs(k), w(max[k]));
  }
}
for (const k in tot) appendFileSync(aus, k + ' ' + tot[k].join(' ') + '\n');
