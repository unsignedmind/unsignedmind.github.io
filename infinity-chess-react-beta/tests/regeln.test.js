import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as engine from '../src/engine/index.js';

const HELL = 1;
const DUNKEL = -1;
const [BAUER, , , TURM, DAME] = [1, 2, 3, 4, 5];

// Stellung auf 5 × 5 aus {Feld: Figur}
function stelle(figuren, { feld = engine.feld(5), am = 0 } = {}) {
  const b = Array(25).fill(0);
  for (const [s, x] of Object.entries(figuren)) b[s] = x;
  return engine.stellung(feld, b, am);
}
const ziele = (g, von) =>
  engine
    .zuege(g)
    .filter((m) => m.from === von)
    .map((m) => m.to)
    .sort((a, b) => a - b);

test('Wer nicht zuerst zieht, setzt zuerst und hat einen Bauern mehr', () => {
  const g = engine.neu({ n: 5, start: 0 });
  assert.equal(g.turn, 1);
  assert.equal(g.hand[1][BAUER], g.hand[0][BAUER] + 1);
});

test('Ein Turm zieht über den Rand hinweg', () => {
  const g = stelle({ 0: HELL * TURM, 12: HELL, 18: DUNKEL, 13: DUNKEL });
  assert.deepEqual(ziele(g, 0), [1, 2, 3, 4, 5, 10, 15, 20]);
});

test('Ein Loch stoppt den Turm, ein Portal versetzt ihn', () => {
  const loch = stelle({ 0: TURM, 12: HELL, 18: DUNKEL }, { feld: engine.feld(5, [2]) });
  assert.ok(!ziele(loch, 0).includes(2));
  const portal = stelle({ 0: TURM, 12: HELL, 23: DUNKEL }, { feld: engine.feld(5, [], [1, 18]) });
  assert.ok(ziele(portal, 0).includes(18));
  assert.ok(!ziele(portal, 0).includes(1));
});

test('Ein Bauer wird zur Dame, wenn er den gegnerischen Rand überquert', () => {
  const g = stelle({ 2: BAUER, 11: HELL, 13: DUNKEL, 14: DUNKEL });
  engine.mach(g, { from: 2, to: 22, t: BAUER });
  assert.equal(g.b[22], DAME);
});

test('Wer nur noch eine Figur hat, verliert', () => {
  assert.equal(engine.ende(stelle({ 0: 1, 1: 1, 12: -1, 13: -1 })), null);
  assert.equal(engine.ende(stelle({ 0: 1, 1: 1, 12: -1 })).sieger, 0);
  assert.equal(engine.ende(stelle({ 0: 1, 12: -1, 13: -1 })).sieger, 1);
});

test('Nach 20 ruhigen Halbzügen entscheiden die Verluste', () => {
  const g = stelle({ 0: 1, 1: 1, 12: -1, 13: -1 });
  g.quiet = engine.QUIET;
  assert.equal(engine.ende(g).sieger, -1);
  g.max = [2, 3];
  assert.equal(engine.ende(g).sieger, 0);
});

test('Der Bot liefert in jeder Stärke einen erlaubten Zug und lässt die Stellung unverändert', () => {
  const g = stelle({ 20: 4, 21: 1, 22: 2, 2: -4, 3: -1, 4: -2 });
  const vorher = structuredClone(g);
  const erlaubt = engine.zuege(g).map((m) => `${m.from}-${m.to}`);
  for (const staerke of [0, 0.5, 1, 2, 3.5, engine.STAERKE.voll]) {
    const m = engine.bot(g, staerke, 50);
    assert.ok(erlaubt.includes(`${m.from}-${m.to}`));
  }
  assert.deepEqual(g, vorher);
});
