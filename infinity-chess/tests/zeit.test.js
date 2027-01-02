import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { beiNeuemTag } from '../src/lib/zeit.ts';

test('Ein neuer Tag wird bemerkt, auch nach dem Aufwecken, und nur einmal gemeldet', () => {
  mock.timers.enable({ apis: ['Date', 'setInterval'], now: new Date(2026, 11, 31, 23, 59, 50) });
  const seite = new EventTarget();
  seite.hidden = false;
  Object.assign(globalThis, { document: seite, addEventListener() {} });
  let n = 0;
  beiNeuemTag(() => n++);
  const wecke = () => seite.dispatchEvent(new Event('visibilitychange'));

  wecke();
  assert.equal(n, 0);
  mock.timers.tick(60000); // offen über Mitternacht
  assert.equal(n, 1);

  seite.hidden = true;
  mock.timers.setTime(new Date(2027, 0, 2, 9).getTime());
  wecke();
  assert.equal(n, 1); // im Hintergrund noch nicht
  seite.hidden = false;
  wecke();
  wecke();
  assert.equal(n, 2);
  mock.timers.reset();
});
