import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEKTIONEN } from '../src/data/lektionen.js';
import * as engine from '../src/engine/index.js';
import { schlagwege, trifft } from '../src/engine/uebung.js';

// Genau eine dunkle Figur ist richtig, und jeder Weg zu ihr führt über den Rand
function pruefe(vorgabe) {
  const u = engine.uebung(vorgabe),
    { g, von, nach } = u,
    { n } = g.f;
  const richtig = g.b.flatMap((x, s) =>
    x < 0 && (u.wer ? trifft(g, s, nach) : trifft(g, von, s)) ? [s] : [],
  );
  const text = JSON.stringify({ vorgabe, u });
  assert.deepEqual(richtig, [u.loesung], text);
  assert.ok(g.b[u.loesung] < 0, text);
  for (const w of schlagwege(g, von, nach))
    assert.ok(engine.raender(n, von, w).length >= (vorgabe.ecke ? 2 : 1), text);
  if (vorgabe.art) assert.equal(Math.abs(g.b[von]), vorgabe.art, text);
  // Der Doppelgänger muss auf dem Lernbrett zu sehen sein
  const doppel = [((nach / n) | 0) - u.weg[0], (nach % n) - u.weg[1]];
  assert.ok(
    doppel.every((x) => x >= -3 && x < n + 3),
    text,
  );
  return u;
}

test('Aufgaben sind eindeutig und gehen nur über den Rand', () => {
  for (const n of [5, 6, 7])
    for (const art of [0, 1, 2, 3, 4, 5])
      for (const wer of [false, true])
        for (let i = 0; i < 40; i++) {
          pruefe({ n, art, wer });
          if (art === 1 || art === 2) pruefe({ n, art, wer, ecke: true });
        }
});

test('Jeder Schritt jeder Lektion lässt sich erzeugen, nur der erste zeigt die Lösung', () => {
  for (const l of LEKTIONEN) {
    assert.equal(l.schritte.length, 5);
    assert.deepEqual(
      l.schritte.map((s) => !!s.zeig),
      [true, false, false, false, false],
    );
    for (const s of l.schritte) pruefe({ n: 5, ...s });
    for (const texte of [l.de, l.en, l.start.de, l.start.en]) {
      assert.equal(texte.length, 2);
      assert.ok(texte.every((t) => t.trim()));
    }
  }
  assert.equal(new Set(LEKTIONEN.map((l) => l.id)).size, LEKTIONEN.length);
});

test('Ob jemand im Weg steht oder die Richtung nicht stimmt, wird unterschieden', () => {
  const b = Array(25).fill(0);
  Object.assign(b, { 0: 4, 1: 1, 3: 1, 2: -2, 12: -1 });
  const g = engine.stellung(engine.feld(5), b);
  assert.equal(engine.versperrt(g, 0, 2), 1);
  assert.equal(engine.versperrt(g, 0, 12), null);
});

test('Über welche Ränder ein Weg führt', () => {
  assert.deepEqual(engine.raender(5, 0, [-2, -1]), ['o', 'l']);
  assert.deepEqual(engine.raender(5, 24, [1, 0]), ['u']);
  assert.deepEqual(engine.raender(5, 12, [1, 2]), []);
});
