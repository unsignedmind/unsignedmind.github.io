// Sucht Aufgaben für das Strategie-Training auf 5 × 5 in Bot-Partien und prüft jede mit der Suche des Coaches.
//   node tools/strategie/suchen.mjs <sekunden> <art> ...    schreibt je Aufgabe eine Zeile JSON
// Arten: setzen, laufen, umwandeln, schau, stark, falle, hinten, stellen, vorsprung, remis.
// Immer spielt der Nutzer Hell.
// Die Ausgabe ist nur eine Vorauswahl, benoten.mjs macht daraus die Aufgaben der App.
import * as engine from '../../src/engine/index.js';
import { zufallsstart } from '../../src/features/partie/zufallsstart.js';

const N = 5;
const WERT = [0, 120, 230, 230, 240, 400];
const SICHER = engine.WIN - 200; // ab hier ist der Sieg erzwungen
const KURZ = 120; // Rechenzeit der ersten Prüfung in ms
const LANG = 1500; // und der zweiten, die jede Aufgabe bestehen muss

const schrift = (b) =>
  Array.from({ length: N }, (_, r) =>
    b
      .slice(r * N, r * N + N)
      .map((x) => (x < 0 ? '.pnbrq'[-x] : '.PNBRQ'[x]))
      .join(''),
  ).join('/');
const neu = (b, start = 0) => engine.stellung(engine.feld(N), b.slice(), start);
const figuren = (g, hell) => g.b.filter((x) => (hell ? x > 0 : x < 0)).length;

// Alle Züge mit genauem Wert, der beste zuerst
const werte = (g, ms) => engine.beste(g, 99, null, ms).liste;

const gedeckt = (g, z) =>
  g.b.some((x, s) => {
    let ja = false;
    if (x < 0 && s !== z) engine.ziele(g, s, (q) => (ja ||= q === z));
    return ja;
  });

function ueberRand(g, m) {
  const w = engine.weglauf(g, m);
  if (!w) return false;
  const r = ((m.from / N) | 0) + w[0],
    c = (m.from % N) + w[1];
  return r < 0 || r >= N || c < 0 || c >= N;
}

// Stellung aus einer laufenden Partie, Hell am Zug
function ausPartie() {
  for (;;) {
    const g = zufallsstart(N, 0);
    for (let k = (Math.random() * 14) | 0; k > 0 && !engine.ende(g); k--)
      engine.mach(g, engine.bot(g, 1.5));
    if (!engine.ende(g) && !g.turn && figuren(g, true) > 2 && figuren(g, false) > 2) return g;
  }
}

// Ein heller Bauer steht vor dem gegnerischen Rand und kann hinüber. In Partien kommt das selten vor, deshalb wird er
// dorthin gesetzt.
function vorDerDame() {
  for (;;) {
    const g = ausPartie(),
      frei = g.b.flatMap((x, s) => (!x && s < N ? [s] : [])),
      bauer = g.b.indexOf(1),
      s = frei[(Math.random() * frei.length) | 0];
    if (bauer < 0 || s === undefined) continue;
    g.b[bauer] = 0;
    g.b[s] = 1;
    const m = engine.zuege(g).find((z) => z.from === s && !g.b[z.to]);
    if (m) return { g: neu(g.b), m };
  }
}

// Bester Wert je geschlagener Figur
function jeOpfer(g, liste) {
  const l = new Map();
  for (const m of liste) if (g.b[m.to] && !l.has(m.to)) l.set(m.to, m.w);
  return [...l].map(([s, w]) => ({ s, w }));
}

const offen = (g) =>
  new Set(
    engine
      .zuege(g)
      .filter((m) => g.b[m.to])
      .map((m) => m.to),
  );

// Jede Art: stelle() liefert einen Anfang oder null, pruefe(a, ms) die Lösung oder null
const ARTEN = {
  setzen: {
    stelle() {
      const g = engine.neu({ n: N, start: 1 });
      for (;;) {
        const h = g.hand[g.turn];
        if (!g.turn && h.reduce((a, b) => a + b) === 1) return h[4] ? { g } : null;
        const x = engine.kopie(g);
        if (!g.turn) x.hand[0] = h.map((_, t) => +(t === [1, 2, 3, 4].find((a) => h[a])));
        engine.mach(g, engine.bot(x, 1));
      }
    },
    // Es braucht ein gutes Feld, eins, auf dem der Turm geschlagen wird, und noch ein schlechtes
    pruefe({ g }, ms) {
      const l = g.b.flatMap((x, s) => {
        if (x) return [];
        const danach = engine.kopie(g);
        engine.mach(danach, { from: -1, to: s, t: 4 });
        const a = engine.beste(danach, 1, null, ms / 8).liste[0];
        return [{ w: -a.w, turm: a.to === s }];
      });
      const schlecht = l.filter((x) => x.w <= -100);
      return l.some((x) => x.w >= 100) && schlecht.length > 1 && schlecht.some((x) => x.turm)
        ? {}
        : null;
    },
  },
  // Der Bauer zieht besser nicht, weil er dort geschlagen wird
  laufen: {
    stelle() {
      return vorDerDame();
    },
    pruefe({ g, m }, ms) {
      const l = werte(g, ms),
        bauer = l.find((z) => z.from === m.from && z.to === m.to).w;
      if (l[0].w - bauer < 250 || l[0].w < 0) return null;
      const danach = engine.kopie(g);
      engine.mach(danach, m);
      if (engine.beste(danach, 1, null, ms / 2).liste[0].to !== m.to) return null;
      return { von: m.from, nach: m.to };
    },
  },
  // Der Bauer wird zur Dame, niemand kann sie schlagen, und es ist der beste Zug
  umwandeln: {
    stelle() {
      const { g, m } = vorDerDame(),
        danach = engine.kopie(g);
      engine.mach(danach, m);
      return gedeckt(danach, m.to) ? null : { g, m };
    },
    pruefe({ g, m }, ms) {
      const [a, b] = werte(g, ms);
      if (a.from !== m.from || a.to !== m.to || a.w < 100 || a.w - b.w < 120) return null;
      return { von: m.from, nach: m.to };
    },
  },
  schau: {
    stelle() {
      const g = ausPartie(),
        o = [...offen(g)],
        frei = o.filter((s) => !gedeckt(g, s));
      return o.length > 1 && frei.length === 1 ? { g: neu(g.b), frei: frei[0] } : null;
    },
    pruefe({ g, frei }, ms) {
      const l = werte(g, ms),
        o = jeOpfer(g, l),
        w = o.find((x) => x.s === frei).w;
      if (w < l[0].w - 20 || w < -100 || o.some((x) => x.s !== frei && x.w > w - 150)) return null;
      return { loesung: frei, falsch: o.filter((x) => x.s !== frei).map((x) => x.s) };
    },
  },
  // Mehrere Figuren sind gefahrlos zu schlagen, die stärkste bringt am meisten
  stark: {
    stelle() {
      const g = ausPartie(),
        o = [...offen(g)],
        max = Math.max(...o.map((s) => WERT[-g.b[s]])),
        frei = o.filter((s) => !gedeckt(g, s)),
        top = frei.filter((s) => WERT[-g.b[s]] === max);
      return top.length === 1 && frei.some((s) => WERT[-g.b[s]] < max - 50)
        ? { g: neu(g.b), loesung: top[0] }
        : null;
    },
    pruefe({ g, loesung }, ms) {
      const l = werte(g, ms),
        [a, b] = jeOpfer(g, l); // l ist sortiert, also auch die Opfer
      return a.s === loesung && a.w >= l[0].w - 20 && a.w >= 100 && a.w - b.w >= 120
        ? { loesung }
        : null;
    },
  },
  // Die stärkste Figur ist gedeckt, eine schwächere gibt es umsonst
  falle: {
    stelle() {
      const g = ausPartie(),
        o = [...offen(g)],
        max = Math.max(...o.map((s) => WERT[-g.b[s]])),
        frei = o.filter((s) => !gedeckt(g, s));
      return frei.length === 1 && WERT[-g.b[frei[0]]] < max - 50
        ? { g: neu(g.b), loesung: frei[0] }
        : null;
    },
    pruefe(a, ms) {
      return ARTEN.stark.pruefe(a, ms);
    },
  },
  hinten: {
    stelle() {
      const g = ausPartie();
      return engine.zuege(g).some((m) => g.b[m.to] && ueberRand(g, m)) ? { g: neu(g.b) } : null;
    },
    pruefe({ g }, ms) {
      const [a, b] = werte(g, ms);
      if (a.w < 200 || (b && a.w - b.w < 200) || !g.b[a.to] || !ueberRand(g, a)) return null;
      return { von: a.from, nach: a.to };
    },
  },
  // Schlagen geht, aber ein ruhiger Zug ist besser: Die Figur steht danach sicher und bedroht zwei zugleich
  stellen: {
    stelle() {
      const g = ausPartie(),
        z = engine.zuege(g);
      return offen(g).size && z.some((m) => !g.b[m.to] && engine.gabel(g, m))
        ? { g: neu(g.b) }
        : null;
    },
    pruefe({ g }, ms) {
      const l = werte(g, ms),
        schlag = l.find((m) => g.b[m.to]);
      return l[0].w >= 100 && !g.b[l[0].to] && engine.gabel(g, l[0]) && l[0].w - schlag.w >= 150
        ? {}
        : null;
    },
  },
  vorsprung: {
    stelle() {
      const g = ausPartie(),
        verlust = (p) => g.max[p] - figuren(g, !p);
      if (verlust(1) - verlust(0) !== 1 || figuren(g, false) < 4) return null;
      g.quiet = 12; // noch 4 Züge je Seite
      return { g };
    },
    // Ruhige Züge müssen zum sicheren Sieg reichen, aber nicht jeder
    pruefe({ g }, ms) {
      const l = werte(g, ms),
        gut = l.filter((m) => m.w > SICHER),
        anteil = gut.length / l.length;
      if (anteil < 0.1 || anteil > 0.6 || !gut.some((m) => !g.b[m.to])) return null;
      return { max: g.max, ruhe: g.quiet };
    },
  },
  // Gleich viel verloren, der Gegner steht stärker: Gewinnen geht nicht, aber die letzten Züge lassen sich überstehen
  remis: {
    stelle() {
      const g = ausPartie(),
        verlust = (p) => g.max[p] - figuren(g, !p),
        wert = (hell) => g.b.reduce((w, x) => w + (x > 0 === hell && x ? WERT[Math.abs(x)] : 0), 0);
      if (verlust(0) !== verlust(1) || !verlust(0) || wert(false) - wert(true) < 100) return null;
      if (figuren(g, true) < 3) return null;
      g.quiet = 14; // noch 3 Züge je Seite
      return { g };
    },
    pruefe({ g }, ms) {
      const l = werte(g, ms),
        gut = l.filter((m) => m.w >= 0),
        anteil = gut.length / l.length;
      // In der kurzen Zeit reicht die Suche noch nicht bis zum Auszählen
      if (ms < LANG) return Math.abs(l[0].w) < 200 ? {} : null;
      if (l[0].w > 100 || anteil < 0.1 || anteil > 0.6) return null;
      if (!gut.some((m) => !g.b[m.to] && m.w === 0)) return null;
      if (l.some((m) => m.w < 0 && m.w > -100)) return null;
      return { max: g.max, ruhe: g.quiet };
    },
  },
};

const [sekunden, ...arten] = process.argv.slice(2);
const bis = Date.now() + sekunden * 1000;
for (let i = 0; Date.now() < bis; i++) {
  const art = arten[i % arten.length],
    { stelle, pruefe } = ARTEN[art];
  const a = stelle();
  if (!a || !pruefe(a, KURZ)) continue;
  const loesung = pruefe(a, LANG);
  if (loesung) console.log(JSON.stringify({ art, b: schrift(a.g.b), ...loesung }));
}
