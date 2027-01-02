// Verbindung zu Firebase, gemeinsam für alle Dienste. Nur über online/dienste.ts laden.
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectDatabaseEmulator,
  getDatabase,
  ref,
  type DatabaseReference,
} from 'firebase/database';
import { Onlinefehler } from '../fehler.ts';
import { EMULATOR, konfig } from '../konfig.ts';

const k = konfig();
if (!k) throw new Onlinefehler('nicht-verfuegbar');

const app = initializeApp(k);
export const auth = getAuth(app);
export const db = getDatabase(app);

if (EMULATOR) {
  const [host, port] = EMULATOR.datenbank.split(':');
  connectDatabaseEmulator(db, host, Number(port));
  connectAuthEmulator(auth, `http://${EMULATOR.anmeldung}`, { disableWarnings: true });
}

export const pfad = (...teile: readonly (string | number)[]): DatabaseReference =>
  ref(db, teile.join('/'));

// Wirft, wenn niemand angemeldet ist
export function meineUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Onlinefehler('abgelehnt');
  return uid;
}
