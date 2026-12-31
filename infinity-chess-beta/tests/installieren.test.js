import assert from 'node:assert/strict';
import { test } from 'node:test';
import { erkenneSystem, teiltUeberPunkte } from '../src/features/installieren/geraet.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15';
const SAFARI_26 = `${IPHONE} (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1`;
const SAFARI_18 = `${IPHONE} (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1`;
const CHROME_IOS = `${IPHONE} (KHTML, like Gecko) CriOS/141.0.0.0 Mobile/15E148 Safari/604.1`;
const ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

test('Das Gerät wird erkannt, auch ein iPad, das sich als Mac ausgibt', () => {
  assert.equal(erkenneSystem(SAFARI_26, 5), 'ios');
  assert.equal(erkenneSystem(CHROME_IOS, 5), 'ios');
  assert.equal(erkenneSystem(ANDROID, 5), 'android');
  assert.equal(erkenneSystem(MAC, 5), 'ios');
  assert.equal(erkenneSystem(MAC, 0), 'pc');
});

test('Nur neues Safari beginnt mit den drei Punkten', () => {
  assert.ok(teiltUeberPunkte(SAFARI_26));
  assert.ok(!teiltUeberPunkte(SAFARI_18));
  assert.ok(!teiltUeberPunkte(CHROME_IOS));
});
