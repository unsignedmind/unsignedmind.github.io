import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOT_ELO, BOT_MIN, botMax, botStaerke, naechsterBot } from '../src/data/botelo.js';
import { STAERKE } from '../src/engine/index.js';
import { neueElo } from '../src/lib/elo.js';

test('Siege gegen Stärkere bringen mehr als gegen Schwächere', () => {
  assert.equal(neueElo(1000, 1000, 1, 20), 1012);
  assert.equal(neueElo(1000, 1000, 0.5, 20), 1000);
  assert.equal(neueElo(1000, 1000, 0, 20), 988);
  assert.equal(neueElo(1000, 1600, 1, 20), 1023);
  assert.equal(neueElo(1000, 400, 1, 20), 1001);
});

test('Die ersten 10 Partien zählen doppelt, unter 100 geht es nicht', () => {
  assert.equal(neueElo(800, 800, 1, 9), 824);
  assert.equal(neueElo(800, 800, 1, 10), 812);
  assert.equal(neueElo(100, 400, 0, 20), 100);
});

test('In jedem Modus steigt die Stärke mit der Elo bis zur vollen', () => {
  for (const [art, bretter] of Object.entries(BOT_ELO))
    for (const [n, l] of Object.entries(bretter)) {
      assert.ok(l.length > 1, `${art}-${n} ist nicht gemessen`);
      assert.equal(l[0], STAERKE.anfaenger);
      assert.equal(l.at(-1), STAERKE.voll);
      l.slice(1).forEach((x, i) => assert.ok(x > l[i], `${art}-${n}: ${l}`));
    }
});

test('Der nächste Bot liegt im Bereich seines Bretts', () => {
  assert.equal(naechsterBot('zufall', 5, 100), BOT_MIN);
  assert.equal(naechsterBot('zufall', 5, 830), 800);
  assert.equal(naechsterBot('zufall', 5, 9999), botMax('zufall', 5));
});

test('Partien aus der Zeit vor der Elo behalten ihre Stärke', () => {
  const stufe = (level) => botStaerke({ art: 'zufall', n: 5, level });
  assert.deepEqual([3, 0, 1, 2].map(stufe), [
    STAERKE.anfaenger,
    STAERKE.leicht,
    STAERKE.mittel,
    STAERKE.voll,
  ]);
});
