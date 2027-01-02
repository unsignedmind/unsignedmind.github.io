// Regeln der Datenbank im Emulator. Der erste Test sichert ab, dass die Regeln überhaupt gelten.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMULATOR, EMULATOR_PROJEKT } from '../../src/online/konfig.ts';

test('Im Namensraum der App gelten die Regeln: Ohne Anmeldung geht nichts', async () => {
  assert.ok(EMULATOR, 'über npm run test:emulator starten');
  // Ein anderer Namensraum als <Projekt>-default-rtdb wäre für alle offen, und jedes Verbot hier bliebe ungeprüft
  const url = `http://${EMULATOR.datenbank}/x.json?ns=${EMULATOR_PROJEKT}-default-rtdb`;
  const schreiben = await fetch(url, { method: 'PUT', body: '1' });
  assert.equal(schreiben.status, 401);
  assert.equal((await fetch(url)).status, 401);
});
