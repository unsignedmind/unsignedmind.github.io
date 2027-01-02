import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baueLager, friereEin } from '../src/state/lager.ts';

test('Nur echte Änderungen werden gemeldet', () => {
  const lager = baueLager(() => ({ a: 1, b: [1] }));
  let n = 0;
  const abmelden = lager.abonniere(() => n++);
  const vorher = lager.lies();
  lager.setze({ a: 1, b: vorher.b });
  lager.setze(() => ({}));
  assert.equal(n, 0);
  assert.equal(lager.lies(), vorher);
  lager.setze((z) => ({ a: z.a + 1 }));
  assert.deepEqual([n, lager.lies()], [1, { a: 2, b: [1] }]);
  assert.equal(vorher.a, 1);
  abmelden();
  lager.zuruecksetzen();
  assert.deepEqual([n, lager.lies().a], [1, 1]);
});

test('Wer sich beim Melden abmeldet, stört die anderen nicht', () => {
  const lager = baueLager(() => ({ a: 1 }));
  const gerufen: string[] = [];
  const abmelden = lager.abonniere(() => {
    gerufen.push('eins');
    abmelden();
  });
  lager.abonniere(() => gerufen.push('zwei'));
  lager.setze({ a: 2 });
  lager.setze({ a: 3 });
  assert.deepEqual(gerufen, ['eins', 'zwei', 'zwei']);
});

test('Werte sind tief eingefroren, Mengen bleiben benutzbar', () => {
  const lager = baueLager(() => ({ g: { b: [1, 2] }, menge: new Set<number>() }));
  assert.throws(() => lager.lies().g.b.push(3), TypeError);
  lager.setze({ g: { b: [5] } });
  assert.throws(() => (lager.lies().g.b[0] = 1), TypeError);
  lager.lies().menge.add(1);
  const kreis: { ich?: unknown } = {};
  kreis.ich = kreis;
  assert.ok(Object.isFrozen(friereEin(kreis)));
});
