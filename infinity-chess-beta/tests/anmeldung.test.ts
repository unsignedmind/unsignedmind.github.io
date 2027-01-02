// Ablauf der Anmeldung gegen eine Attrappe von Firebase. Den echten Dienst prüft tests/emulator/konto.emulator.ts.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { KontoDienst, Nutzer, PartieDienst } from '../src/online/vertrag.ts';
import type { Routenhaken } from '../src/router.ts';
import type { Route } from '../src/state/route.ts';
import { baueBrowser } from './hilfen/browser.ts';

const browser = baueBrowser();
Object.assign(globalThis, { location: { hash: '' }, history: { replaceState() {} } });
Object.assign(process.env, {
  VITE_EMULATOR_DATENBANK: 'localhost:1',
  VITE_EMULATOR_ANMELDUNG: 'localhost:2',
});

const { Onlinefehler } = await import('../src/online/fehler.ts');
const { setzeDienste } = await import('../src/online/dienste.ts');
const { geheZu, geheZurueck, starteRouter } = await import('../src/router.ts');
const { geraet } = await import('../src/stand/geraet.ts');
const { dialogLager } = await import('../src/state/dialog.ts');
const { anmeldungLager } = await import('../src/state/online.ts');
const { ELTERN, routeLager } = await import('../src/state/route.ts');
const { SCHLUESSEL } = await import('../src/state/speicher.ts');
const { mitKonto, starteAnmeldung } = await import('../src/features/anmeldung/ablauf.ts');
const aktionen = await import('../src/features/anmeldung/aktionen.ts');
const haken = await import('../src/features/anmeldung/route.ts');
const { fehlertext } = await import('../src/features/anmeldung/texte.ts');

// ---- Firebase zum Anfassen
const ADA: Nutzer = {
  uid: 'ada',
  email: 'ada@example.com',
  bestaetigt: false,
  anbieter: 'passwort',
};
const server = {
  wer: null as Nutzer | null,
  namen: {} as Record<string, string | null>, // fehlt: noch keine Antwort
  scheitert: {} as Record<string, unknown>,
  protokoll: [] as string[],
};
let nutzerHoerer: ((n: Nutzer | null) => void)[] = [];
let namensHoerer: { uid: string; f: (n: string | null) => void }[] = [];

function melde(n: Nutzer | null) {
  server.wer = n;
  for (const f of [...nutzerHoerer]) f(n);
}
function antworteName(uid: string, name: string | null) {
  server.namen[uid] = name;
  for (const h of [...namensHoerer]) if (h.uid === uid) h.f(name);
}
const schritt = async (name: string) => {
  server.protokoll.push(`${name} ${anmeldungLager.lies().stand}`);
  await Promise.resolve();
  if (server.scheitert[name]) throw server.scheitert[name];
};

const konto: KontoDienst = {
  beobachteNutzer(f) {
    nutzerHoerer.push(f);
    queueMicrotask(() => f(server.wer));
    return () => void (nutzerHoerer = nutzerHoerer.filter((x) => x !== f));
  },
  async registriere(email) {
    await schritt('registriere');
    melde({ ...ADA, email });
  },
  async meldeAn(email) {
    await schritt('meldeAn');
    melde({ ...ADA, email });
  },
  async meldeMitGoogleAn() {
    await schritt('google');
    melde({ ...ADA, anbieter: 'google', bestaetigt: true });
  },
  schickePasswortMail: () => schritt('mail'),
  schickeBestaetigung: () => schritt('bestaetigung'),
  ladeNutzerNeu: async () => server.wer,
  async meldeAb() {
    await schritt('meldeAb');
    melde(null);
  },
  meldeErneutAn: () => schritt('erneut'),
  aenderePasswort: () => schritt('aendere'),
  istNameFrei: async () => true,
  async waehleName(name) {
    await schritt('name');
    antworteName(server.wer!.uid, name);
  },
  beobachteName(uid, f) {
    const h = { uid, f };
    namensHoerer.push(h);
    if (uid in server.namen) f(server.namen[uid]);
    return () => void (namensHoerer = namensHoerer.filter((x) => x !== h));
  },
  beobachteWertung(_uid, f) {
    const verlauf = { p1: 812, p0: 800 };
    f(
      { 'klassisch-5': { elo: 812, best: 812, s: 1, n: 0, r: 0, letzte: 'x', verlauf } },
      { jetzt: 1, beste: 1, letzte: 'x' },
    );
    return () => undefined;
  },
  async loescheKonto() {
    await schritt('loesche');
    melde(null);
  },
};
setzeDienste({
  konto,
  partie: { verlasseAlle: () => schritt('verlasse') } as unknown as PartieDienst,
});

starteRouter({
  ...(Object.fromEntries(Object.keys(ELTERN).map((r) => [r, {}])) as Record<Route, Routenhaken>),
  anmelden: haken.anmeldenHaken,
  registrieren: haken.registrierenHaken,
  passwort: haken.passwortHaken,
  benutzername: haken.benutzernameHaken,
  konto: haken.kontoHaken,
});
geheZu('menue', true);
starteAnmeldung();

const wer = () => {
  const { stand, uid, name } = anmeldungLager.lies();
  return [stand, uid, name];
};
const route = () => routeLager.lies().route;
const ruhe = () => new Promise((ok) => setTimeout(ok));
const fehler = () => aktionen.formularLager.lies().fehler;
const amGeraet = () => [geraet.lies().uid, geraet.lies().name];

beforeEach(async () => {
  server.scheitert = {};
  server.namen = {};
  melde(null);
  geheZu('menue');
  await ruhe();
  aktionen.leereFormular();
  dialogLager.zuruecksetzen();
  server.protokoll = [];
});

test('Ohne Anmeldung lädt nichts, erst das Öffnen der Anmeldung holt Firebase', async () => {
  assert.deepEqual(wer(), ['abgemeldet', null, null]);
  assert.equal(nutzerHoerer.length, 0);
  assert.ok(!browser.speicher.has(SCHLUESSEL.online));
  geheZu('anmelden');
  await ruhe();
  assert.equal(nutzerHoerer.length, 1);
  assert.deepEqual(wer(), ['abgemeldet', null, null]);
});

test('Wer von einer Einladung kommt, landet nach Registrieren und Name wieder dort', async () => {
  const gerufen: string[] = [];
  geheZu('beitreten');
  mitKonto(() => gerufen.push(`${route()} ${anmeldungLager.lies().stand}`));
  assert.equal(route(), 'anmelden');
  geheZu('registrieren');
  server.namen.ada = null;
  await aktionen.registriere(' ada@example.com ', 'geheim123');
  assert.equal(route(), 'benutzername');
  assert.deepEqual(wer(), ['ohnename', 'ada', null]);
  assert.equal(anmeldungLager.lies().email, 'ada@example.com');
  assert.deepEqual(amGeraet(), [null, null]); // bis zum Namen gilt der Gast-Stand
  assert.equal(gerufen.length, 0);
  await aktionen.waehleName(' Ada ');
  assert.deepEqual(wer(), ['angemeldet', 'ada', 'Ada']);
  assert.deepEqual(amGeraet(), ['ada', 'Ada']);
  assert.deepEqual(gerufen, ['beitreten angemeldet']);
  assert.equal(route(), 'beitreten');
  mitKonto(() => gerufen.push('sofort'));
  assert.equal(gerufen.length, 2);
});

test('Wer die Anmeldung verlässt, bei dem geschieht später nichts mehr', async () => {
  geheZu('beitreten');
  mitKonto(() => assert.fail('abgebrochen'));
  geheZurueck();
  assert.equal(route(), 'beitreten');
  geheZu('einstellungen');
  geheZu('anmelden');
  server.namen.ada = 'Ada';
  await aktionen.meldeAn('ada@example.com', 'geheim123');
  assert.equal(route(), 'einstellungen');
});

test('Den Namen kann man später wählen, auch von der Kontoseite aus', async () => {
  geheZu('anmelden');
  server.namen.ada = null;
  await aktionen.meldeAn('ada@example.com', 'geheim123');
  assert.equal(route(), 'benutzername');
  geheZurueck();
  assert.equal(route(), 'menue');
  geheZu('konto');
  assert.equal(route(), 'konto');
  geheZu('benutzername');
  await aktionen.waehleName('ab');
  assert.deepEqual(fehler(), { bei: 'name', art: 'name-ungueltig' });
  assert.deepEqual(server.protokoll, ['meldeAn abgemeldet']); // gar nicht erst gefragt
  server.scheitert.name = new Onlinefehler('name-vergeben');
  await aktionen.waehleName('Ada');
  assert.deepEqual(fehler(), { bei: 'name', art: 'name-vergeben' });
  server.scheitert = {};
  await aktionen.waehleName('Ada');
  assert.equal(route(), 'konto');
});

test('Die Routen passen zum Stand', async () => {
  for (const r of ['konto', 'benutzername']) {
    geheZu(r);
    assert.equal(route(), 'anmelden', r);
  }
  geheZu('menue');
  server.namen.ada = null;
  melde(ADA);
  geheZu('anmelden');
  assert.equal(route(), 'benutzername');
  geheZu('einstellungen');
  antworteName('ada', 'Ada');
  for (const r of ['anmelden', 'registrieren', 'passwort', 'benutzername']) {
    geheZu(r);
    assert.equal(route(), 'einstellungen', r);
  }
  geheZu('konto');
  geheZurueck();
  assert.equal(route(), 'einstellungen');
});

test('Ein Fehler steht am richtigen Formular und verschwindet beim Wechsel', async () => {
  geheZu('anmelden');
  server.scheitert.meldeAn = new Onlinefehler('falsche-daten');
  assert.equal(await aktionen.meldeAn('ada@example.com', 'x'), false);
  assert.deepEqual(fehler(), { bei: 'anmelden', art: 'falsche-daten' });
  assert.equal(aktionen.formularLager.lies().laeuft, null);
  server.scheitert.meldeAn = new Error('?');
  await aktionen.meldeAn('ada@example.com', 'x');
  assert.equal(fehler()?.art, 'unbekannt');
  geheZu('registrieren');
  assert.equal(fehler(), null);
  assert.equal(aktionen.formularLager.lies().email, 'ada@example.com');
  await aktionen.registriere('ada@example.com', 'kurz');
  assert.equal(fehler()?.art, 'passwort-schwach');
  assert.ok(!server.protokoll.some((x) => x.startsWith('registriere')));
});

test('Ein offenes Google-Fenster hält die Anmeldung mit Passwort nicht auf', async (t) => {
  geheZu('anmelden');
  let zu = (_: unknown) => {};
  t.mock.method(konto, 'meldeMitGoogleAn', () => new Promise((_, nein) => (zu = nein)));
  const fenster = aktionen.meldeMitGoogleAn();
  server.namen.ada = 'Ada';
  await aktionen.meldeAn('ada@example.com', 'geheim123');
  zu(new Onlinefehler('fenster-zu'));
  assert.equal(await fenster, false);
  assert.equal(fehler(), null); // der ältere Versuch meldet nichts mehr
  assert.equal(wer()[0], 'angemeldet');
});

const alsAda = async () => {
  server.namen.ada = 'Ada';
  melde(ADA);
  await ruhe();
  server.protokoll = [];
};

test('Die Online-Elo kommt in der Form der Bot-Elo an und geht mit der Anmeldung', async () => {
  await alsAda();
  assert.deepEqual(anmeldungLager.lies().werte['klassisch-5'].verlauf, [800, 812]);
  assert.equal(anmeldungLager.lies().serie?.beste, 1);
  assert.equal(anmeldungLager.lies().werteDa, true);
  melde(null);
  assert.equal(anmeldungLager.lies().werteDa, false);
  assert.deepEqual(anmeldungLager.lies().werte, {});
  assert.equal(anmeldungLager.lies().serie, null);
});

test('Mit dem Namen vom letzten Mal geht es auch ohne Antwort der Datenbank weiter', () => {
  geraet.aendere((g) => ({ ...g, uid: 'ada', name: 'Ada' }));
  melde(ADA); // namen.ada fehlt: keine Antwort
  assert.deepEqual(wer(), ['angemeldet', 'ada', 'Ada']);
  melde({ ...ADA, uid: 'bob' });
  assert.deepEqual(wer(), ['laedt', 'bob', null]); // ein anderes Konto wartet auf seinen Namen
  assert.deepEqual(amGeraet(), [null, null]);
});

test('Ohne gültige Anmeldung bei Firebase vergisst auch das Gerät, wer da war', async () => {
  await alsAda();
  assert.deepEqual(amGeraet(), ['ada', 'Ada']);
  geheZu('konto');
  melde(null);
  assert.deepEqual(wer(), ['abgemeldet', null, null]);
  assert.deepEqual(amGeraet(), [null, null]);
  assert.equal(route(), 'menue');
});

test('Abmelden: erst der Stand, dann das Gerät, zuletzt Firebase', async () => {
  await alsAda();
  geheZu('konto');
  const reihe: string[] = [];
  const enden = [
    anmeldungLager.abonniere(() => reihe.push(`stand ${geraet.lies().uid}`)),
    geraet.abonniere(() => reihe.push(`geraet ${anmeldungLager.lies().stand}`)),
  ];
  await aktionen.meldeAb();
  for (const ende of enden) ende();
  assert.deepEqual(reihe, ['stand ada', 'geraet abgemeldet']);
  assert.deepEqual(server.protokoll, ['meldeAb abgemeldet']);
  assert.equal(server.wer, null);
  assert.equal(route(), 'menue');
});

test('Löschen: erneut anmelden, Partien verlassen, dann löschen', async () => {
  await alsAda();
  geheZu('konto');
  aktionen.oeffneKontodialog('kontoloeschen');
  await aktionen.loescheKonto('geheim123');
  // Ab „laedt“ schreibt der Abgleich nicht mehr
  assert.deepEqual(server.protokoll, ['erneut angemeldet', 'verlasse laedt', 'loesche laedt']);
  assert.deepEqual(wer(), ['abgemeldet', null, null]);
  assert.deepEqual(amGeraet(), [null, null]);
  assert.equal(route(), 'menue');
  assert.deepEqual(dialogLager.lies().offen, { frage: true });
});

test('Mit falschem Passwort bleibt beim Löschen alles, wie es ist', async () => {
  await alsAda();
  geheZu('konto');
  aktionen.oeffneKontodialog('kontoloeschen');
  server.scheitert.erneut = new Onlinefehler('falsche-daten');
  await aktionen.loescheKonto('falsch');
  assert.deepEqual(server.protokoll, ['erneut angemeldet']);
  assert.deepEqual(wer(), ['angemeldet', 'ada', 'Ada']);
  assert.ok(dialogLager.lies().offen.kontoloeschen);
});

test('Bricht das Löschen ab, sagt der Server, was noch da ist, und es geht von vorn', async () => {
  await alsAda();
  geheZu('konto');
  aktionen.oeffneKontodialog('kontoloeschen');
  server.scheitert.verlasse = new Onlinefehler('kein-netz');
  await aktionen.loescheKonto('geheim123');
  await ruhe();
  assert.deepEqual(wer(), ['angemeldet', 'ada', 'Ada']);
  assert.deepEqual(fehler(), { bei: 'loeschen', art: 'kein-netz' });

  // Daten weg, Konto noch da. Der Name vom Gerät darf jetzt nicht mehr gelten, sonst schriebe der Abgleich wieder.
  server.scheitert = { loesche: new Onlinefehler('unbekannt') };
  server.namen.ada = null;
  const staende: string[] = [];
  const ende = anmeldungLager.abonniere(() => staende.push(anmeldungLager.lies().stand));
  await aktionen.loescheKonto('geheim123');
  await ruhe();
  ende();
  assert.ok(!staende.includes('angemeldet'), staende.join());
  assert.deepEqual(wer(), ['ohnename', 'ada', null]);
  assert.equal(route(), 'konto');
  assert.ok(dialogLager.lies().offen.kontoloeschen);

  server.scheitert = {};
  await aktionen.loescheKonto('geheim123');
  assert.deepEqual(wer(), ['abgemeldet', null, null]);
});

test('Passwort ändern schließt den Dialog nur, wenn es geklappt hat', async () => {
  await alsAda();
  geheZu('konto');
  aktionen.oeffneKontodialog('passwortneu');
  server.scheitert.aendere = new Onlinefehler('falsche-daten');
  await aktionen.aenderePasswort('falsch', 'neues1234');
  assert.ok(dialogLager.lies().offen.passwortneu);
  server.scheitert = {};
  await aktionen.aenderePasswort('geheim123', 'neues1234');
  assert.deepEqual(dialogLager.lies().offen, {});
  aktionen.oeffneKontodialog('passwortneu');
  geheZurueck();
  assert.deepEqual(dialogLager.lies().offen, {});
});

test('Die Kontoseite bemerkt die bestätigte Adresse und schickt dann keine Mail mehr', async () => {
  await alsAda();
  server.wer = { ...ADA, bestaetigt: true };
  await aktionen.schickeBestaetigung();
  assert.equal(anmeldungLager.lies().bestaetigt, true);
  assert.deepEqual(server.protokoll, []);
});

test('Ein Anmeldefehler lässt offen, ob es an Adresse oder Passwort liegt', () => {
  assert.match(
    fehlertext('anmelden', 'falsche-daten'),
    /^(E-Mail oder Passwort|Email or password)/,
  );
});
