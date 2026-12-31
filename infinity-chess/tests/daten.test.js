import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STARTS } from '../src/data/startstellungen.js';
import { RAETSEL } from '../src/data/tagesraetsel.js';
import * as engine from '../src/engine/index.js';

test('Jede Startstellung füllt ihr Brett und ist noch nicht entschieden', () => {
  for (const [n, liste] of Object.entries(STARTS))
    for (const text of liste) {
      const b = engine.liesFiguren(text);
      assert.equal(b.length, n * n, text);
      assert.equal(engine.ende(engine.stellung(engine.feld(+n), b)), null, text);
    }
});

test('Jedes Tagesrätsel ist ein volles Brett und noch nicht entschieden', () => {
  for (const text of Object.values(RAETSEL).flat()) {
    const b = engine.liesFiguren(text);
    assert.equal(b.length, 25, text);
    assert.equal(engine.ende(engine.stellung(engine.feld(5), b)), null, text);
  }
});

test('Rätsel in 2 Zügen haben genau einen richtigen ersten Zug', () => {
  for (const text of RAETSEL[2]) {
    const g = engine.stellung(engine.feld(5), engine.liesFiguren(text));
    assert.equal(engine.loesungen(g, 2).length, 1, text);
  }
});
