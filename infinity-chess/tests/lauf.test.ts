import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baueLauf } from '../src/lib/lauf.ts';

test('beginne und brichAb machen frühere ungültig, merke nicht', () => {
  const lauf = baueLauf();
  const a = lauf.beginne();
  const b = lauf.merke();
  assert.deepEqual([a(), b()], [true, true]);
  const c = lauf.beginne();
  assert.deepEqual([a(), b(), c()], [false, false, true]);
  lauf.brichAb();
  assert.equal(c(), false);
  assert.equal(lauf.merke()(), true);
});
