// Benotet für jede gefundene Aufgabe alle Züge mit viel Rechenzeit und behält nur, was eindeutig ist.
//   node tools/strategie/benoten.mjs <eingabe.jsonl> <teil> <teile>    schreibt je Aufgabe eine Zeile JSON
// Ergebnis: gut (Züge oder beim Aufstellen Felder), schlecht (Zug → Antwort des Gegners). Alles andere ist in Ordnung, aber
// nicht das Beste. So gilt in der App nie ein guter Zug als Fehler.
import { readFileSync } from 'node:fs';
import * as engine from '../../src/engine/index.js';
import { trifft } from '../../src/engine/uebung.js';

const N = 5;
const WERT = [0, 120, 230, 230, 240, 400];
const SICHER = engine.WIN - 200;
const ZEIT = 2500; // je Stellung in ms
const ANTWORT = 200; // je Antwort des Gegners

const lies = (t) => engine.liesFiguren(t.replaceAll('/', '').replaceAll(/\.+/g, (x) => x.length));
const neu = (b, start = 0) => engine.stellung(engine.feld(N), b, start);
const schluessel = (m) => `${m.from}-${m.to}`;
// Mehr als etwa zwei Figuren Vorsprung macht keinen Unterschied
const note = (w) => Math.min(w, 600);

const nach = (g, m) => {
  const x = engine.kopie(g);
  engine.mach(x, m);
  return x;
};
const gedeckt = (g, z) => g.b.some((x, s) => x < 0 && s !== z && trifft(g, s, z));
const ueberRand = (g, m) => engine.raender(N, m.from, engine.weglauf(g, m)).length > 0;

function benoteZuege(g) {
  const l = engine.beste(g, 99, null, ZEIT).liste,
    top = note(l[0].w),
    gut = l.filter((m) => m.w > SICHER || top - note(m.w) <= 40),
    schlecht = {};
  for (const m of l) {
    if (top - note(m.w) < 150 || m.w >= 150) continue;
    const x = nach(g, m);
    if (engine.ende(x)) continue;
    const a = engine.beste(x, 1, null, ANTWORT).liste[0];
    schlecht[schluessel(m)] = [a.from, a.to];
  }
  return { l, gut, schlecht };
}

function setzen(b) {
  const gut = [],
    schlecht = {};
  b.forEach((x, s) => {
    if (x) return;
    const c = b.slice();
    c[s] = 4;
    const a = engine.beste(neu(c, 1), 1, null, 500).liste[0];
    if (-a.w >= 100) gut.push(s);
    if (-a.w <= -100) schlecht[s] = [a.from, a.to];
  });
  const turm = Object.entries(schlecht).filter(([s, a]) => +s === a[1]);
  return gut.length && turm.length && Object.keys(schlecht).length > 1 ? { gut, schlecht } : null;
}

// Zusätzliche Bedingungen je Art. Was für die Erklärung nötig ist, muss hier für jeden guten Zug gelten.
const BEDINGUNG = {
  laufen: (a, g, { schlecht }) => schlecht[`${a.von}-${a.nach}`]?.[1] === a.nach,
  umwandeln: (a, g, { gut }) =>
    gut.length === 1 &&
    gut[0].from === a.von &&
    gut[0].to === a.nach &&
    !gedeckt(nach(g, gut[0]), a.nach),
  schau: (a, g, n) => {
    const l = falscheOpfer(a, g, n);
    return nurOpfer(a, g, n) && l.length > 0 && l.every((x) => x.every(zurueck(n)));
  },
  stark: (a, g, n) =>
    nurOpfer(a, g, n) &&
    falscheOpfer(a, g, n).length > 0 &&
    g.b.every(
      (x, s) => s === a.loesung || !wirdGeschlagen(g, s) || WERT[-x] < WERT[-g.b[a.loesung]],
    ),
  falle: (a, g, n) => nurOpfer(a, g, n) && falscheOpfer(a, g, n).some((l) => l.every(zurueck(n))),
  stellen: (a, g, { l, gut, schlecht }) =>
    gut.every((m) => !g.b[m.to] && engine.gabel(g, m)) &&
    l.some((m) => g.b[m.to] && schlecht[schluessel(m)]),
  hinten: (a, g, { gut }) => gut.every((m) => g.b[m.to] && ueberRand(g, m)),
};
const wirdGeschlagen = (g, z) => g.b[z] < 0 && g.b.some((x, s) => x > 0 && trifft(g, s, z));
// Alle guten Züge schlagen die gesuchte Figur, und dort kann niemand zurückschlagen
const nurOpfer = (a, g, { gut }) =>
  gut.every((m) => m.to === a.loesung && !gedeckt(nach(g, m), m.to));
// Schlechte Schläge, nach geschlagener Figur geordnet
const falscheOpfer = (a, g, { l, schlecht }) =>
  Object.values(
    Object.groupBy(
      l.filter((m) => g.b[m.to] && m.to !== a.loesung),
      (m) => m.to,
    ),
  ).filter((x) => x.every((m) => schlecht[schluessel(m)]));
const zurueck =
  ({ schlecht }) =>
  (m) =>
    schlecht[schluessel(m)][1] === m.to;

const [datei, teil, teile] = process.argv.slice(2);
const alle = readFileSync(datei, 'utf8')
  .trim()
  .split('\n')
  .map((x) => JSON.parse(x));
for (const a of alle.filter((_, i) => i % teile === +teil)) {
  const b = lies(a.b);
  if (a.art === 'vorsprung') {
    // schon in der Suche bis zum sicheren Sieg gerechnet
    console.log(JSON.stringify(a));
    continue;
  }
  if (a.art === 'setzen') {
    const n = setzen(b);
    if (n) console.log(JSON.stringify({ art: a.art, b: a.b, ...n }));
    continue;
  }
  const g = neu(b),
    n = benoteZuege(g);
  if (n.gut[0].w < 50 || !BEDINGUNG[a.art](a, g, n)) continue;
  console.log(
    JSON.stringify({
      art: a.art,
      b: a.b,
      ...(a.art === 'laufen' && { bauer: a.von }),
      gut: n.gut.map((m) => [m.from, m.to]),
      schlecht: n.schlecht,
    }),
  );
}
