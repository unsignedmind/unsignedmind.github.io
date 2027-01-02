// Lädt Firebase wie die App und prüft, dass Datenbank und Anmeldung antworten
import assert from 'node:assert/strict';
import { after, mock, test } from 'node:test';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { get, goOffline } from 'firebase/database';
import {
  auth,
  db,
  meineUid,
  mitFrist,
  pfad,
  schreibe,
  serverzeit,
} from '../../src/online/firebase/app.ts';

after(() => goOffline(db));

test('Die App spricht mit den Emulatoren, und die Regeln gelten auch für sie', async () => {
  const { user } = await createUserWithEmailAndPassword(auth, 'a@example.com', 'geheim123');
  assert.equal(meineUid(), user.uid);
  await assert.rejects(get(pfad('x')), /Permission denied/);
  await signOut(auth);
  assert.throws(meineUid);
});

test('Fehler der Datenbank kommen übersetzt an, auch ohne Verbindung', async () => {
  await assert.rejects(mitFrist(get(pfad('x'))), { art: 'abgelehnt' });
  await assert.rejects(schreibe({ 'x/a': 1 }), { art: 'abgelehnt' });
  assert.ok(Math.abs(serverzeit() - Date.now()) < 5000);

  goOffline(db);
  mock.timers.enable({ apis: ['setTimeout'] });
  const ohneNetz = Promise.all([
    assert.rejects(mitFrist(get(pfad('x'))), { art: 'kein-netz' }),
    assert.rejects(schreibe({ 'x/a': 1 }), { art: 'kein-netz' }),
  ]);
  mock.timers.tick(10_000);
  await ohneNetz;
  mock.timers.reset();
});
