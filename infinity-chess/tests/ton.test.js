import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as engine from '../src/engine/index.js';
import { BOTS } from '../src/data/bots.js';
import { SPRUECHE } from '../src/data/sprueche.js';
import { KLAENGE } from '../src/ui/klaenge.js';
import { STIMMEN } from '../src/ui/stimmen.js';
import { endklang, STIMMUNG, zugklang } from '../src/ui/zugklang.js';

// Stellung auf 5 × 5 aus {Feld: Figur}, dunkle Figuren negativ
function stelle(figuren, dran = 0) {
  const b = Array(25).fill(0);
  for (const [s, t] of Object.entries(figuren)) b[s] = t;
  return engine.stellung(engine.feld(5), b, dran);
}
function klang(figuren, von, nach, dran) {
  const g = stelle(figuren, dran),
    m = engine.zuege(g).find((m) => m.from === von && m.to === nach);
  assert.ok(m, `${von} -> ${nach} ist kein Zug`);
  const davor = JSON.stringify(g.b),
    z = zugklang(g, m);
  assert.equal(JSON.stringify(g.b), davor); // rechnet nur auf einer Kopie
  return z;
}
const TURM = 4;
const WEIT_WEG = { 2: -1, 3: -1, 21: 1 }; // damit keine Seite schon verloren hat

test('Ziehen und Schlagen klingen verschieden, Dunkel klingt tiefer', () => {
  assert.deepEqual(klang({ 12: TURM, ...WEIT_WEG }, 12, 13), {
    name: 'ziehen',
    rand: null,
    dame: false,
    tief: false,
  });
  assert.equal(klang({ 12: TURM, 13: -2, ...WEIT_WEG }, 12, 13).name, 'schlagen');
  assert.equal(klang({ 12: -TURM, ...WEIT_WEG }, 12, 13, 1).tief, true);
});

test('Über den Rand geht es auf der einen Seite hinaus und auf der anderen herein', () => {
  // 11 und 13 versperren den direkten Weg
  assert.deepEqual(klang({ 10: TURM, 11: 1, 2: -1, 3: -1 }, 10, 14).rand, [-1, 1]);
  assert.deepEqual(klang({ 14: TURM, 13: 1, 2: -1, 3: -1 }, 14, 10).rand, [1, -1]);
});

test('Setzen klingt, Aussetzen nicht', () => {
  const g = engine.neu({ n: 5, modus: 'klassisch', start: 0 });
  assert.equal(zugklang(g, engine.zuege(g)[0]).name, 'setzen');
  assert.equal(zugklang(g, { from: -2, to: -2 }), null);
  assert.equal(zugklang(g, null), null);
});

test('Ein Bauer, der zur Dame wird, klingt danach', () => {
  let gefunden = 0;
  for (let s = 0; s < 25; s++) {
    const g = stelle({ [s]: 1, 12: s === 12 ? 1 : 4, 11: -2, 13: -2 });
    for (const m of engine.zuege(g).filter((m) => m.t === 1)) {
      const danach = engine.kopie(g);
      engine.mach(danach, m);
      const wird = danach.b[m.to] === 5;
      assert.equal(zugklang(g, m).dame, wird);
      gefunden += wird;
    }
  }
  assert.ok(gefunden);
});

test('Das Ende klingt gegen den Bot nach Sieg oder Niederlage, zu zweit immer nach Sieg', () => {
  assert.equal(endklang({ sieger: 0 }, true), 'sieg');
  assert.equal(endklang({ sieger: 1 }, true), 'niederlage');
  assert.equal(endklang({ sieger: 1 }, false), 'sieg');
  assert.equal(endklang({ sieger: -1 }, true), 'remis');
});

test('Jeder Bot hat eine kurze Stimme und schweigt bei ruhigen Zügen', () => {
  assert.deepEqual(Object.keys(STIMMEN).sort(), BOTS.map((b) => b.name).sort());
  for (const [d] of Object.values(STIMMEN)) assert.ok(d <= 0.3);
  const anlaesse = Object.keys(Object.values(SPRUECHE)[0]);
  assert.deepEqual(Object.keys(STIMMUNG).sort(), anlaesse.filter((a) => a !== 'ruhig').sort());
});

test('Alle Klänge, die das Spiel aufruft, gibt es', () => {
  for (const name of ['setzen', 'ziehen', 'schlagen', 'rand', 'dame', 'sieg', 'niederlage'])
    assert.ok(KLAENGE[name], name);
  for (const name of ['remis', 'geloest', 'tick', 'richtig', 'falsch'])
    assert.ok(KLAENGE[name], name);
});
