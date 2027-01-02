// Verbindung zu Firebase, gemeinsam für alle Dienste. Nur über online/dienste.ts laden.
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectDatabaseEmulator,
  getDatabase,
  onValue,
  ref,
  update,
  type DatabaseReference,
} from 'firebase/database';
import { FASSUNG } from '../../lib/fassung.ts';
import { Onlinefehler } from '../fehler.ts';
import { EMULATOR, konfig } from '../konfig.ts';

const k = konfig();
if (!k) throw new Onlinefehler('nicht-verfuegbar');

// Firebase merkt sich die Anmeldung je Domain. Der Name trennt Haupt-App und Beta, sonst meldete eine die andere mit an, und
// deren Gast-Stand zöge ungefragt ins Konto um.
const app = initializeApp(k, FASSUNG.name);
export const auth = getAuth(app);
export const db = getDatabase(app);

if (EMULATOR) {
  const [host, port] = EMULATOR.datenbank.split(':');
  connectDatabaseEmulator(db, host, Number(port));
  connectAuthEmulator(auth, `http://${EMULATOR.anmeldung}`, { disableWarnings: true });
}

// Schon der erste Verweis öffnet die Verbindung. Deshalb läuft die Uhr erst mit, wenn jemand die Datenbank braucht.
let versatz = 0;
let uhrLaeuft = false;
function starteUhr(): void {
  if (uhrLaeuft) return;
  uhrLaeuft = true;
  onValue(ref(db, '.info/serverTimeOffset'), (s) => {
    versatz = Number(s.val()) || 0;
  });
}
// Vor der ersten Verbindung gilt die Uhr des Geräts
export function serverzeit(): number {
  starteUhr();
  return Date.now() + versatz;
}

export function pfad(...teile: readonly (string | number)[]): DatabaseReference {
  starteUhr();
  return ref(db, teile.join('/'));
}

// Fehler der Datenbank. Die der Anmeldung kennt firebase/konto.ts.
export function uebersetze(e: unknown): Onlinefehler {
  if (e instanceof Onlinefehler) return e;
  const text =
    e instanceof Error ? `${(e as Error & { code?: string }).code ?? ''} ${e.message}` : '';
  if (/permission[ _-]denied/i.test(text)) return new Onlinefehler('abgelehnt', e);
  if (/offline|network|disconnect/i.test(text)) return new Onlinefehler('kein-netz', e);
  return new Onlinefehler('unbekannt', e);
}

const FRIST = 10_000;
// Für jeden einzelnen Zugriff: Ohne Verbindung warten get(), update() und runTransaction() ewig. Übersetzt auch Fehler.
// Nach „kein-netz“ kann Firebase trotzdem noch schreiben, sobald die Verbindung steht.
export async function mitFrist<T>(zugriff: Promise<T>): Promise<T> {
  let wecker: ReturnType<typeof setTimeout> | undefined;
  const frist = new Promise<never>((_, nein) => {
    wecker = setTimeout(() => nein(new Onlinefehler('kein-netz')), FRIST);
  });
  try {
    return await Promise.race([zugriff, frist]);
  } catch (e) {
    throw uebersetze(e);
  } finally {
    clearTimeout(wecker);
  }
}

// Mehrere Pfade zugleich, ganz oder gar nicht
export function schreibe(werte: Record<string, unknown>): Promise<void> {
  starteUhr();
  return mitFrist(update(ref(db), werte));
}

// Wirft, wenn niemand angemeldet ist
export function meineUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Onlinefehler('abgelehnt');
  return uid;
}
