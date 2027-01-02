// Lädt Firebase wie die App und prüft, dass Datenbank und Anmeldung antworten
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { get, goOffline } from 'firebase/database';
import { auth, db, meineUid, pfad } from '../../src/online/firebase/app.ts';

after(() => goOffline(db));

test('Die App spricht mit den Emulatoren, und die Regeln gelten auch für sie', async () => {
  const { user } = await createUserWithEmailAndPassword(auth, 'a@example.com', 'geheim123');
  assert.equal(meineUid(), user.uid);
  await assert.rejects(get(pfad('x')), /Permission denied/);
  await signOut(auth);
  assert.throws(meineUid);
});
