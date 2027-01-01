// Dritte, strenge Prüfung der Aufgaben mit viel Rechenzeit und die Antwort des Gegners auf jeden falschen Zug.
//   node tools/strategie/pruefen.mjs <eingabe.jsonl> <teil> <teile>
import { readFileSync } from 'node:fs';
import * as engine from '../../src/engine/index.js';
import { weglauf } from '../../src/engine/wege.js';
const N = 5,
  L = (t) =>
    [...t.replaceAll('/', '')].map((c) => {
      const i = '.PNBRQ'.indexOf(c.toUpperCase());
      return !i ? 0 : c === c.toUpperCase() ? i : -i;
    });
const G = (b, s = 0) => engine.stellung(engine.feld(N), b, s);
const antwort = (g, m) => {
  const x = engine.kopie(g);
  engine.mach(x, m);
  if (engine.ende(x)) return null;
  const r = engine.beste(x, 1, null, 250).liste[0];
  return { zug: [r.from, r.to], weg: weglauf(x, r), schlag: !!x.b[r.to] };
};
const [datei, teil, teile] = process.argv.slice(2);
const alle = readFileSync(datei, 'utf8')
  .trim()
  .split('\n')
  .map((x) => JSON.parse(x));
for (const a of alle.filter((_, i) => i % teile === +teil)) {
  const b = L(a.b),
    g = G(b);
  let ok;
  const aus = { ...a };
  if (a.art === 'setzen') {
    const l = b.flatMap((x, s) => {
      if (x) return [];
      const c = b.slice();
      c[s] = 4;
      const h = G(c, 1),
        r = engine.beste(h, 1, null, 500).liste[0];
      return [{ s, w: -r.w, zug: [r.from, r.to], weg: weglauf(h, r), schlag: !!c[r.to] }];
    });
    const gut = l.filter((x) => x.w >= 100),
      schlecht = l.filter((x) => x.w <= -100);
    ok = gut.length > 0 && gut.length <= 4 && gut.length + schlecht.length === l.length;
    aus.gut = gut.map((x) => x.s);
    aus.antworten = Object.fromEntries(
      schlecht.map(({ s, zug, weg, schlag }) => [s, { zug, weg, schlag }]),
    );
  } else if (a.art === 'vorsprung')
    ok = true; // schon in der Suche bis zum sicheren Sieg gerechnet
  else {
    const l = engine.beste(g, 99, null, 3000).liste,
      top = l[0].w,
      z = (f) => Math.max(-Infinity, ...l.filter(f).map((m) => m.w));
    if (a.art === 'laufen') {
      const p = z((m) => m.from === a.von && m.to === a.nach),
        q = z((m) => m.from !== a.von || m.to !== a.nach);
      ok = a.ja ? p >= 100 && p - q >= 100 : q >= 0 && q - p >= 200;
      aus.antworten = a.ja ? {} : { [a.nach]: antwort(g, { from: a.von, to: a.nach, t: 1 }) };
    } else if (a.art === 'hinten') {
      const p = z((m) => m.from === a.von && m.to === a.nach);
      ok = p >= 200 && p - z((m) => m.from !== a.von || m.to !== a.nach) >= 150;
    } else {
      const p = z((m) => m.to === a.loesung);
      ok = p >= 100 && p >= top - 20 && a.falsch.every((s) => p - z((m) => m.to === s) >= 120);
      aus.von = l.find((m) => m.to === a.loesung).from;
      aus.antworten = Object.fromEntries(
        a.falsch.map((s) => {
          const m = l.find((m) => m.to === s);
          return [s, { von: m.from, ...antwort(g, m) }];
        }),
      );
    }
  }
  console.log(JSON.stringify({ ok, ...aus }));
}
