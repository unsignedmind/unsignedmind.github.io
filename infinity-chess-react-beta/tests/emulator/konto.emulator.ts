// Das Konto im Emulator, mit den Regeln der Datenbank und so, wie die App es benutzt
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { get, goOffline, goOnline, serverTimestamp } from 'firebase/database';
import { auth, db, pfad, schreibe } from '../../src/online/firebase/app.ts';
import { kontoDienst as k } from '../../src/online/firebase/konto.ts';
import { EMULATOR, EMULATOR_PROJEKT } from '../../src/online/konfig.ts';
import type { Nutzer } from '../../src/online/vertrag.ts';

const PASSWORT = 'geheim123';
let nr = 0;
let email = '';
beforeEach(async () => {
  await k.meldeAb();
  email = `konto${++nr}@example.com`;
});
after(() => goOffline(db));

const art = (a: string) => ({ art: a });
const wert = async (...teile: string[]) => (await get(pfad(...teile))).val() as unknown;
const uid = () => auth.currentUser!.uid;

// Am Dienst vorbei, mit allen Rechten
const alsServer = async (weg: string, inhalt?: unknown): Promise<unknown> =>
  (
    await fetch(`http://${EMULATOR!.datenbank}/${weg}.json?ns=${EMULATOR_PROJEKT}-default-rtdb`, {
      method: inhalt === undefined ? 'GET' : 'PUT',
      headers: { Authorization: 'Bearer owner' },
      ...(inhalt !== undefined && { body: JSON.stringify(inhalt) }),
    })
  ).json();

// Mails, die Firebase verschickt hätte
async function mails(an: string): Promise<{ requestType: string; oobLink: string }[]> {
  const r = await fetch(
    `http://${EMULATOR!.anmeldung}/emulator/v1/projects/${EMULATOR_PROJEKT}/oobCodes`,
  );
  const { oobCodes } = (await r.json()) as {
    oobCodes: { email: string; requestType: string; oobLink: string }[];
  };
  return oobCodes.filter((c) => c.email === an);
}

// Was das Google-Fenster liefern würde
const mitGoogle = (an: string) =>
  signInWithCredential(
    auth,
    GoogleAuthProvider.credential(JSON.stringify({ sub: an, email: an, email_verified: true })),
  );

test('Registrieren meldet an und schickt die Bestätigung, der Klick darin kommt an', async () => {
  const gemeldet: (Nutzer | null)[] = [];
  const ende = k.beobachteNutzer((n) => gemeldet.push(n));
  await k.registriere(email, PASSWORT);
  const nutzer = { uid: uid(), email, bestaetigt: false, anbieter: 'passwort' };
  assert.deepEqual(gemeldet.at(-1), nutzer);
  const [mail] = await mails(email);
  assert.equal(mail.requestType, 'VERIFY_EMAIL');
  await fetch(mail.oobLink);
  assert.deepEqual(await k.ladeNutzerNeu(), { ...nutzer, bestaetigt: true });
  await k.meldeAb();
  assert.equal(gemeldet.at(-1), null);
  assert.equal(await k.ladeNutzerNeu(), null);
  ende();
});

test('Fehler beim Registrieren sagen, woran es liegt', async () => {
  await k.registriere(email, PASSWORT);
  await k.meldeAb();
  await assert.rejects(k.registriere(email, PASSWORT), art('email-vergeben'));
  await assert.rejects(k.registriere('keine', PASSWORT), art('email-ungueltig'));
  await assert.rejects(k.registriere('b' + email, '123'), art('passwort-schwach'));
});

test('Anmelden und „Passwort vergessen“ verraten nicht, ob es eine Adresse gibt', async () => {
  await k.registriere(email, PASSWORT);
  await k.meldeAb();
  await assert.rejects(k.meldeAn(email, 'falsch123'), art('falsche-daten'));
  await assert.rejects(k.meldeAn('gibtsnicht@example.com', PASSWORT), art('falsche-daten'));
  await assert.rejects(k.meldeAn(email, ''), art('falsche-daten'));
  await k.schickePasswortMail('gibtsnicht@example.com');
  await k.schickePasswortMail(email);
  assert.deepEqual(await mails('gibtsnicht@example.com'), []);
  assert.ok((await mails(email)).some((m) => m.requestType === 'PASSWORD_RESET'));
  await k.meldeAn(email, PASSWORT);
  assert.equal(auth.currentUser?.email, email);
});

test('Ein neues Passwort gibt es nur mit dem alten', async () => {
  await k.registriere(email, PASSWORT);
  await assert.rejects(k.aenderePasswort('falsch123', 'neues1234'), art('falsche-daten'));
  await assert.rejects(k.aenderePasswort(PASSWORT, '123'), art('passwort-schwach'));
  await k.aenderePasswort(PASSWORT, 'neues1234');
  await k.meldeAb();
  await assert.rejects(k.meldeAn(email, PASSWORT), art('falsche-daten'));
  await k.meldeAn(email, 'neues1234');
});

test('Der Benutzername entsteht samt Profil, groß und klein geschrieben ist er derselbe', async () => {
  await k.registriere(email, PASSWORT);
  const ich = uid();
  const namen: (string | null)[] = [];
  const ende = k.beobachteName(ich, (n) => namen.push(n));
  assert.equal(await k.istNameFrei('Ärger_1'), true);
  await k.waehleName('Ärger_1');
  assert.equal(await wert('namen', 'ärger_1'), ich);
  const profil = (await wert('profil', ich)) as { name: string; seit: number };
  assert.equal(profil.name, 'Ärger_1');
  assert.ok(Math.abs(profil.seit - Date.now()) < 60_000);
  assert.equal(namen.at(-1), 'Ärger_1');
  ende();
  // Nach einem Abbruch noch einmal: nichts ändert sich, auch kein zweiter Name
  await k.waehleName('Ärger_1');
  await k.waehleName('Anders');
  assert.equal(await wert('namen', 'anders'), null);

  await k.meldeAb();
  await k.registriere('b' + email, PASSWORT);
  assert.equal(await k.istNameFrei('äRGER_1'), false);
  await assert.rejects(k.waehleName('äRGER_1'), art('name-vergeben'));
  await assert.rejects(k.waehleName('mit Leerzeichen'), art('name-ungueltig'));
  assert.equal(await wert('profil', uid()), null);
});

test('Auch an der Prüfung vorbei geben die Regeln einen Namen nur einmal her', async () => {
  await k.registriere(email, PASSWORT);
  await k.waehleName('Erster');
  const erster = uid();
  await k.meldeAb();
  await k.registriere('b' + email, PASSWORT);
  await assert.rejects(
    schreibe({
      'namen/erster': uid(),
      [`profil/${uid()}`]: { name: 'Erster', seit: serverTimestamp() },
    }),
    art('abgelehnt'),
  );
  assert.equal(await wert('namen', 'erster'), erster);
  assert.equal(await wert('profil', uid()), null); // ganz oder gar nicht
  await k.waehleName('Zweiter');
});

test('Löschen entfernt alles Eigene und dann das Konto, der Name ist wieder frei', async () => {
  await k.registriere(email, PASSWORT);
  await k.waehleName('Weg' + nr);
  const ich = uid();
  for (const wo of ['konto', 'buchungen', 'botpartien', 'fortschritt', 'wertung', 'spieler'])
    await alsServer(`${wo}/${ich}`, { etwas: 1 });
  await assert.rejects(k.meldeErneutAn('falsch123'), art('falsche-daten'));
  await k.meldeErneutAn(PASSWORT);
  await k.loescheKonto();
  assert.equal(auth.currentUser, null);
  const alles = JSON.stringify(await alsServer(''));
  assert.ok(!alles.includes(ich), alles);
  await assert.rejects(k.meldeAn(email, PASSWORT), art('falsche-daten'));
  await k.registriere(email, PASSWORT);
  await k.waehleName('Weg' + nr);
});

test('Sind nur die Daten schon weg, geht Löschen beim zweiten Anlauf zu Ende', async () => {
  await k.registriere(email, PASSWORT);
  await k.waehleName('Halb' + nr);
  await alsServer(`profil/${uid()}`, null);
  await alsServer(`namen/halb${nr}`, null);
  await k.meldeErneutAn(PASSWORT);
  await k.loescheKonto();
  assert.equal(auth.currentUser, null);
});

test('Liegt die Anmeldung zu lange zurück, löscht es gar nichts', async (t) => {
  await k.registriere(email, PASSWORT);
  await k.waehleName('Alt' + nr);
  const u = auth.currentUser!;
  const echt = u.getIdTokenResult.bind(u);
  t.mock.method(u, 'getIdTokenResult', async (neu: boolean) => ({
    ...(await echt(neu)),
    authTime: new Date(Date.now() - 36e5).toUTCString(),
  }));
  await assert.rejects(k.loescheKonto(), art('neu-anmelden'));
  assert.equal(await wert('namen', 'alt' + nr), u.uid);
});

test('Google: neuer Nutzer ohne Namen, erkennbar am Anbieter', async () => {
  const gemeldet: (Nutzer | null)[] = [];
  const ende = k.beobachteNutzer((n) => gemeldet.push(n));
  await mitGoogle(email);
  assert.deepEqual(gemeldet.at(-1), { uid: uid(), email, bestaetigt: true, anbieter: 'google' });
  assert.equal(await wert('profil', uid()), null);
  await k.waehleName('Goo' + nr);
  await k.loescheKonto(); // die Anmeldung ist frisch
  assert.equal(gemeldet.at(-1), null);
  ende();
});

test('Online-Elo kommt je Brett an, die Serie getrennt', async () => {
  await k.registriere(email, PASSWORT);
  await k.waehleName('Elo' + nr);
  const brett = { elo: 812, best: 812, s: 1, n: 0, r: 0, letzte: 'x', verlauf: { p0: 800 } };
  const serie = { jetzt: 1, beste: 1, letzte: 'x' };
  await alsServer(`wertung/${uid()}`, { 'klassisch-5': brett, serie });
  const da = await new Promise((ok) => {
    const ende = k.beobachteWertung(uid(), (...x) => {
      ok(x);
      setTimeout(() => ende());
    });
  });
  assert.deepEqual(da, [{ 'klassisch-5': brett }, serie]);
});

test('Ohne Verbindung endet das Warten mit „kein Netz“', { timeout: 40_000 }, async () => {
  await k.registriere(email, PASSWORT);
  goOffline(db);
  await assert.rejects(k.waehleName('Offline'), art('kein-netz'));
  goOnline(db);
  await k.waehleName('Offline');
});

test('Hat ein anderes Gerät das Konto gelöscht, ist man nach dem Neuladen abgemeldet', async () => {
  await k.registriere(email, PASSWORT);
  const r = await fetch(
    `http://${EMULATOR!.anmeldung}/identitytoolkit.googleapis.com/v1/projects/${EMULATOR_PROJEKT}/accounts:delete`,
    {
      method: 'POST',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({ localId: uid() }),
    },
  );
  assert.equal(r.status, 200);
  await assert.rejects(k.ladeNutzerNeu(), art('neu-anmelden'));
  assert.equal(auth.currentUser, null);
});
