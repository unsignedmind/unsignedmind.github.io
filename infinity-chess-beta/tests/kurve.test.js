import assert from 'node:assert/strict';
import { test } from 'node:test';
import { achse } from '../src/lib/kurve.js';

test('Die Achse zeigt mindestens 100 Elo, auch bei kleinen Änderungen', () => {
  for (const werte of [
    [800, 808],
    [800, 800],
    [100, 100],
    [1203, 1191, 1199],
  ]) {
    const l = achse(werte);
    assert.ok(l.at(-1) - l[0] >= 100, `${werte}: ${l}`);
  }
});

test('Alle Werte liegen auf der Achse, mit wenigen Linien in gleichem Abstand', () => {
  for (const werte of [
    [800, 808],
    [100, 2400],
    [800, 848, 890, 860],
    [100, 112],
    [787, 1013],
  ]) {
    const l = achse(werte);
    assert.ok(l[0] >= 0 && l[0] <= Math.min(...werte) && l.at(-1) >= Math.max(...werte), `${l}`);
    assert.ok(l.length >= 3 && l.length <= 6, `${l}`);
    assert.equal(new Set(l.slice(1).map((x, i) => x - l[i])).size, 1);
  }
});
