import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEUESTE, NEUIGKEITEN, neuSeit } from '../src/data/neuigkeiten.js';

test('Neuigkeiten sind ab 1 lückenlos nummeriert und in beiden Sprachen vollständig', () => {
  NEUIGKEITEN.forEach((n, i) => {
    assert.equal(n.nr, i + 1);
    for (const texte of [n.de, n.en]) {
      assert.equal(texte.length, 2);
      assert.ok(texte.every((t) => t.trim()));
    }
  });
});

test('Gezeigt wird nur, was seit der letzten gesehenen Nummer dazukam, das Neueste zuerst', () => {
  const liste = [{ nr: 1 }, { nr: 2 }, { nr: 3 }];
  const nummern = (gesehen) => neuSeit(gesehen, liste).map((n) => n.nr);
  assert.deepEqual(nummern(0), [3, 2, 1]);
  assert.deepEqual(nummern(1), [3, 2]);
  assert.deepEqual(nummern(3), []);
  assert.deepEqual(neuSeit(NEUESTE), []);
});
