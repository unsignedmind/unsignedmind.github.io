import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  type ActionCodeSettings,
  type User,
} from 'firebase/auth';
import { get, onValue, serverTimestamp } from 'firebase/database';
import type { Netzwertung, Siegesserie } from '../../state/online.ts';
import { Onlinefehler, type Fehlerart } from '../fehler.ts';
import { NAME_MUSTER, namensschluessel } from '../protokoll.ts';
import type { KontoDienst, Nutzer } from '../vertrag.ts';
import { auth, meineUid, mitFrist, pfad, schreibe, uebersetze } from './app.ts';

// ---- Fehler
// Ob es eine Adresse gibt, ob das Passwort falsch oder das Konto gesperrt ist: alles 'falsche-daten'
const ARTEN: Readonly<Record<string, Fehlerart>> = {
  'auth/invalid-email': 'email-ungueltig',
  'auth/missing-email': 'email-ungueltig',
  'auth/email-already-in-use': 'email-vergeben',
  'auth/account-exists-with-different-credential': 'email-vergeben',
  'auth/credential-already-in-use': 'email-vergeben',
  'auth/weak-password': 'passwort-schwach',
  'auth/password-does-not-meet-requirements': 'passwort-schwach',
  'auth/missing-password': 'falsche-daten',
  'auth/invalid-credential': 'falsche-daten',
  'auth/invalid-login-credentials': 'falsche-daten',
  'auth/wrong-password': 'falsche-daten',
  'auth/user-not-found': 'falsche-daten',
  'auth/user-disabled': 'falsche-daten',
  'auth/user-mismatch': 'falsche-daten',
  'auth/too-many-requests': 'zu-viele-versuche',
  'auth/quota-exceeded': 'zu-viele-versuche',
  'auth/popup-closed-by-user': 'fenster-zu',
  'auth/popup-blocked': 'fenster-zu',
  'auth/cancelled-popup-request': 'fenster-zu',
  'auth/user-cancelled': 'fenster-zu',
  'auth/requires-recent-login': 'neu-anmelden',
  'auth/user-token-expired': 'neu-anmelden',
  'auth/network-request-failed': 'kein-netz',
  'auth/timeout': 'kein-netz',
  'auth/operation-not-allowed': 'nicht-verfuegbar',
  'auth/configuration-not-found': 'nicht-verfuegbar',
  'auth/unauthorized-domain': 'nicht-verfuegbar',
};

const codeVon = (e: unknown): string =>
  e instanceof Error && 'code' in e && typeof e.code === 'string' ? e.code : '';

function alsFehler(e: unknown): Onlinefehler {
  const art = ARTEN[codeVon(e)];
  return art ? new Onlinefehler(art, e) : uebersetze(e);
}

const mitFehlern =
  <A extends unknown[], T>(f: (...a: A) => Promise<T>) =>
  async (...a: A): Promise<T> => {
    try {
      return await f(...a);
    } catch (e) {
      throw alsFehler(e);
    }
  };

// ---- Anmeldung
function ich(): User {
  if (!auth.currentUser) throw new Onlinefehler('neu-anmelden');
  return auth.currentUser;
}

// Google kann zu einem Konto mit Passwort dazukommen, dann bleibt es eines mit Passwort
const hatPasswort = (u: User): boolean =>
  u.providerData.some((p) => p.providerId === EmailAuthProvider.PROVIDER_ID);

const alsNutzer = (u: User): Nutzer => ({
  uid: u.uid,
  email: u.email,
  bestaetigt: u.emailVerified,
  anbieter: hatPasswort(u) ? 'passwort' : 'google',
});

function google(vorgaben: Record<string, string>): GoogleAuthProvider {
  const g = new GoogleAuthProvider();
  g.setCustomParameters(vorgaben);
  return g;
}

// Mails und Google-Fenster in der Sprache der Seite
function setzeSprache(): void {
  auth.languageCode = globalThis.document?.documentElement.lang || null;
}

// Wohin „Weiter“ auf der Seite führt, die sich aus der Mail öffnet
const zurueck = (): ActionCodeSettings | undefined =>
  globalThis.location && { url: location.origin + location.pathname };

async function schickeBestaetigung(): Promise<void> {
  setzeSprache();
  await sendEmailVerification(ich(), zurueck());
}

const meldeMitPasswortErneutAn = (passwort: string) => {
  const u = ich();
  return reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email ?? '', passwort));
};

// ---- Benutzername
const liesNamen = async (uid: string): Promise<string | null> =>
  (await mitFrist(get(pfad('profil', uid, 'name')))).val() as string | null;
const besitzer = async (name: string): Promise<string | null> =>
  (await mitFrist(get(pfad('namen', namensschluessel(name))))).val() as string | null;

async function waehleName(name: string): Promise<void> {
  if (!NAME_MUSTER.test(name)) throw new Onlinefehler('name-ungueltig');
  const uid = meineUid();
  if (await liesNamen(uid)) return; // schon gewählt, etwa vor einem Abbruch oder in einem anderen Tab
  const pruefe = async () => {
    const wer = await besitzer(name);
    if (wer && wer !== uid) throw new Onlinefehler('name-vergeben');
  };
  await pruefe();
  try {
    await schreibe({
      [`namen/${namensschluessel(name)}`]: uid,
      [`profil/${uid}`]: { name, seit: serverTimestamp() },
    });
  } catch (e) {
    if (!(e instanceof Onlinefehler && e.art === 'abgelehnt')) throw e;
    if (await liesNamen(uid)) return;
    await pruefe(); // jemand war gleichzeitig schneller
    throw e;
  }
}

// ---- Löschen
const EIGENES = [
  'profil',
  'wertung',
  'spieler',
  'konto',
  'buchungen',
  'botpartien',
  'fortschritt',
] as const;
const FRISCH = 4 * 60_000; // Firebase verlangt zum Löschen eine Anmeldung aus den letzten fünf Minuten

async function loescheKonto(): Promise<void> {
  const u = ich();
  // Vorher prüfen, sonst wären die Daten weg und das Konto noch da. Beide Zeiten stammen vom Server.
  const marke = await u.getIdTokenResult(true);
  if (Date.parse(marke.issuedAtTime) - Date.parse(marke.authTime) > FRISCH)
    throw new Onlinefehler('neu-anmelden');
  const name = await liesNamen(u.uid);
  const weg: Record<string, null> = Object.fromEntries(
    EIGENES.map((wo) => [`${wo}/${u.uid}`, null]),
  );
  if (name) weg[`namen/${namensschluessel(name)}`] = null;
  await schreibe(weg);
  await deleteUser(u);
}

const nichts = () => undefined; // das Abonnement endet mit der Anmeldung

export const kontoDienst: KontoDienst = {
  beobachteNutzer: (f) => onAuthStateChanged(auth, (u) => f(u && alsNutzer(u))),

  registriere: mitFehlern(async (email, passwort) => {
    await createUserWithEmailAndPassword(auth, email, passwort);
    // Das Konto steht schon. Kommt die Mail nicht weg, lässt sie sich auf der Kontoseite noch einmal schicken.
    await schickeBestaetigung().catch(nichts);
  }),
  meldeAn: mitFehlern(async (email, passwort) => {
    await signInWithEmailAndPassword(auth, email, passwort);
  }),
  meldeMitGoogleAn: mitFehlern(async () => {
    setzeSprache();
    await signInWithPopup(auth, google({ prompt: 'select_account' }));
  }),
  schickePasswortMail: mitFehlern(async (email) => {
    setzeSprache();
    try {
      await sendPasswordResetEmail(auth, email, zurueck());
    } catch (e) {
      if (codeVon(e) !== 'auth/user-not-found') throw e;
    }
  }),
  schickeBestaetigung: mitFehlern(schickeBestaetigung),
  ladeNutzerNeu: mitFehlern(async () => {
    if (auth.currentUser) await reload(auth.currentUser);
    return auth.currentUser && alsNutzer(auth.currentUser);
  }),
  meldeAb: mitFehlern(() => signOut(auth)),
  meldeErneutAn: mitFehlern(async (passwort) => {
    if (passwort !== null) {
      await meldeMitPasswortErneutAn(passwort);
      return;
    }
    const u = ich();
    setzeSprache();
    await reauthenticateWithPopup(u, google(u.email ? { login_hint: u.email } : {}));
  }),
  aenderePasswort: mitFehlern(async (altes, neues) => {
    await meldeMitPasswortErneutAn(altes);
    await updatePassword(ich(), neues);
  }),

  istNameFrei: mitFehlern(async (name) => (await besitzer(name)) === null),
  waehleName: mitFehlern(waehleName),
  beobachteName: (uid, f) =>
    onValue(pfad('profil', uid, 'name'), (s) => f(s.val() as string | null), nichts),
  beobachteWertung: (uid, f) =>
    onValue(
      pfad('wertung', uid),
      (s) => {
        const { serie, ...werte } = (s.val() ?? {}) as Record<string, unknown>;
        f(werte as Record<string, Netzwertung>, (serie as Siegesserie | undefined) ?? null);
      },
      nichts,
    ),
  loescheKonto: mitFehlern(loescheKonto),
};
