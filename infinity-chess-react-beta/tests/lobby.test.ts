// Einladen und Beitreten ohne Firebase: Links, Codes, Wege zwischen den Bildschirmen und Fehlerfälle
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Einladung, LobbyDienst } from '../src/online/vertrag.ts';
import type { Kopf, Onlinepartie } from '../src/state/online.ts';
import { baueBrowser } from './hilfen/browser.ts';

const umgebung = process.env;
umgebung.VITE_EMULATOR_DATENBANK = '127.0.0.1:1'; // schaltet Online ein, angesprochen wird nichts
umgebung.VITE_EMULATOR_ANMELDUNG = '127.0.0.1:2';
baueBrowser();
const adresse = new URL('https://unsignedmind.github.io/infinity-chess-react-beta/');
const geteilt: { url?: string; text?: string }[] = [];
const kopiert: string[] = [];
const navi: Record<string, unknown> = {};
Object.defineProperty(globalThis, 'navigator', { value: navi, configurable: true });
Object.assign(globalThis, {
  location: adresse,
  history: {
    replaceState: (_x: unknown, _t: string, url: URL | string) =>
      void (adresse.href = new URL(url, adresse).href),
  },
  scrollTo() {},
  document: { hidden: false, addEventListener() {} },
});

const { Onlinefehler } = await import('../src/online/fehler.ts');
const { setzeDienste } = await import('../src/online/dienste.ts');
const { anmeldungLager, onlineLager } = await import('../src/state/online.ts');
const { routeLager } = await import('../src/state/route.ts');
const { dialogLager } = await import('../src/state/dialog.ts');
const { geheZu, starteRouter } = await import('../src/router.ts');
const { beitretenHaken, einladungHaken } = await import('../src/features/lobby/route.ts');
const { menueHaken } = await import('../src/features/menue/route.ts');
const lobby = await import('../src/features/lobby/ablauf.ts');
const { kartentitel, zeitProZug } = await import('../src/features/lobby/texte.ts');
const { ausgangVon } = await import('../src/features/lobby/bilanz.ts');
const einrichten = await import('../src/features/einrichten/einrichten.ts');

starteRouter({
  menue: menueHaken,
  beitreten: beitretenHaken,
  einladung: einladungHaken,
} as Parameters<typeof starteRouter>[0]);

const KOPF: Kopf = {
  v: 1,
  von: 'anna',
  art: 'klassisch',
  n: 5,
  start: 0,
  zeit: 0,
  zoom: false,
  erstellt: 1,
  bis: Date.now() + 1e9,
  code: 'T7K4',
};
const EINLADUNG: Einladung = {
  pid: 'p1',
  kopf: KOPF,
  von: { uid: 'anna', name: 'Anna', elo: 812 },
};
const partie = (mehr: Partial<Onlinepartie> = {}, kopf: Partial<Kopf> = {}): Onlinepartie => ({
  pid: 'p1',
  ich: 0,
  netz: { kopf: { ...KOPF, ...kopf }, zuege: [] },
  gegner: null,
  phase: 'wartet',
  partie: null,
  dran: false,
  uhrEnde: null,
  anspruchAb: null,
  ausstehend: false,
  fehler: null,
  ...mehr,
});

const aufrufe: string[] = [];
const scheitere = (art: ConstructorParameters<typeof Onlinefehler>[0]) => () =>
  Promise.reject(new Onlinefehler(art));
function dienste(d: Partial<LobbyDienst> = {}) {
  const merke =
    <T>(name: string, wert: T) =>
    (...a: unknown[]) => {
      aufrufe.push([name, ...a.filter((x) => typeof x === 'string')].join(' '));
      return Promise.resolve(wert);
    };
  setzeDienste({
    lobby: {
      erstelle: merke('erstelle', { pid: 'p1', code: 'T7K4' }),
      ziehZurueck: merke('ziehZurueck', undefined),
      sieheEin: merke('sieheEin', EINLADUNG),
      sieheAn: merke('sieheAn', EINLADUNG),
      tritBei: merke('tritBei', undefined),
      revanche: merke('revanche', 'p2'),
      lehneRevancheAb: merke('lehneRevancheAb', undefined),
      ...d,
    },
  });
}
const ruhe = () => new Promise((r) => setImmediate(r));
const route = () => routeLager.lies().route;
const beitritt = () => lobby.beitrittLager.lies();

beforeEach(() => {
  for (const l of [
    anmeldungLager,
    onlineLager,
    routeLager,
    dialogLager,
    lobby.lobbyLager,
    lobby.beitrittLager,
    lobby.angebotLager,
  ])
    l.zuruecksetzen();
  aufrufe.length = geteilt.length = kopiert.length = 0;
  adresse.href = 'https://unsignedmind.github.io/infinity-chess-react-beta/';
  navi.share = undefined;
  navi.clipboard = { writeText: async (x: string) => void kopiert.push(x) };
  anmeldungLager.setze({ stand: 'angemeldet', uid: 'mika', name: 'Mika' });
  dienste();
  geheZu('menue', true);
});

test('Der Link bleibt im Unterordner, und der Start übernimmt ihn ohne die Route zu stören', () => {
  adresse.hash = '#einladung';
  const link = lobby.einladungslink('T7K4');
  assert.equal(link, 'https://unsignedmind.github.io/infinity-chess-react-beta/?einladung=T7K4');
  adresse.href = link.replace('T7K4', '%20t7k4');
  assert.equal(lobby.uebernimmEinladungslink(), true);
  assert.equal(beitritt().code, 'T7K4');
  assert.equal(adresse.search, '');
  assert.equal(lobby.uebernimmEinladungslink(), false); // nach dem Neuladen nicht noch einmal
});

test('Ein kaputter Link öffnet die Eingabe mit Hinweis', () => {
  adresse.search = '?einladung=T7K';
  assert.equal(lobby.uebernimmEinladungslink(), true);
  assert.deepEqual([beitritt().code, beitritt().eingabe, beitritt().falsch], ['', 'T7K', true]);
});

test('Codes verzeihen Kleinschreibung, Leerzeichen und den ganzen Link', async () => {
  for (const text of [' t7 k4 ', 'T7-K4', 'https://x.de/a/?einladung=t7k4#menue']) {
    lobby.oeffneCodeeingabe();
    lobby.tippeCode(text);
    lobby.pruefeCode();
    await ruhe();
    assert.equal(beitritt().code, 'T7K4', text);
    assert.equal(beitritt().einladung, EINLADUNG);
  }
  lobby.oeffneCodeeingabe();
  lobby.tippeCode('T7K0');
  lobby.pruefeCode();
  assert.equal(beitritt().falsch, true);
  lobby.tippeCode('T7K');
  assert.equal(beitritt().falsch, false);
});

test('Falsch, abgelaufen und ohne Netz bleiben als Fehler stehen, neu versuchen geht', async () => {
  for (const art of ['code-unbekannt', 'code-abgelaufen', 'kein-netz'] as const) {
    dienste({ sieheEin: scheitere(art) });
    lobby.beitrittLager.setze({ code: 'T7K4' });
    await lobby.sucheEinladung();
    assert.deepEqual([beitritt().fehler, beitritt().laedt], [art, false]);
  }
  dienste();
  await lobby.sucheEinladung();
  assert.deepEqual([beitritt().fehler, beitritt().einladung], [null, EINLADUNG]);
});

test('Eine späte Antwort auf einen alten Code zählt nicht mehr', async () => {
  let antworte = (_: Einladung) => {};
  dienste({ sieheEin: () => new Promise((ok) => (antworte = ok)) });
  lobby.beitrittLager.setze({ code: 'T7K4' });
  void lobby.sucheEinladung();
  await ruhe();
  lobby.andererCode();
  antworte(EINLADUNG);
  await ruhe();
  assert.equal(beitritt().einladung, null);
});

test('Mitspielen tritt einmal bei und öffnet die Partie', async () => {
  lobby.beitrittLager.setze({ code: 'T7K4' });
  geheZu('beitreten');
  await ruhe();
  lobby.spieleMit();
  lobby.spieleMit(); // doppelt getippt
  await ruhe();
  assert.deepEqual(aufrufe, ['sieheEin T7K4', 'tritBei p1']);
  assert.equal(onlineLager.lies().offen, 'p1');
  assert.equal(route(), 'onlinepartie');
});

test('Schon besetzt: Die Einladung bleibt mit Hinweis stehen', async () => {
  dienste({ tritBei: scheitere('schon-besetzt') });
  lobby.beitrittLager.setze({ code: 'T7K4' });
  geheZu('beitreten');
  await ruhe();
  lobby.spieleMit();
  await ruhe();
  assert.equal(lobby.lobbyLager.lies().fehler, 'schon-besetzt');
  assert.equal(route(), 'beitreten');
  lobby.andererCode();
  assert.equal(lobby.lobbyLager.lies().fehler, null);
});

test('Ohne Anmeldung geht es zur Anmeldung, der Code bleibt, beigetreten wird noch nicht', async () => {
  anmeldungLager.setze({ stand: 'abgemeldet', uid: null });
  lobby.beitrittLager.setze({ code: 'T7K4' });
  geheZu('beitreten');
  await ruhe();
  lobby.spieleMit();
  assert.equal(route(), 'anmelden');
  assert.equal(beitritt().code, 'T7K4');
  geheZu('beitreten'); // so kommt man von der Anmeldung zurück
  await ruhe();
  assert.ok(beitritt().einladung);
  assert.ok(!aufrufe.includes('tritBei p1'));
  geheZu('menue');
  assert.equal(beitritt().code, '');
});

test('Erstellen zeigt die Einladung, tritt jemand bei, geht es in die Partie', async () => {
  lobby.erstelleEinladung({ art: 'klassisch', n: 5, start: 0, zeit: 0, zoom: false });
  await ruhe();
  assert.equal(route(), 'einladung');
  assert.equal(lobby.lobbyLager.lies().frisch?.code, 'T7K4');
  onlineLager.setze({ laufend: { p1: partie() } });
  assert.equal(route(), 'einladung');
  onlineLager.setze({ laufend: { p1: partie({ phase: 'setzen' }) } });
  assert.equal(route(), 'onlinepartie');
});

test('Wer beim Erstellen schon weitergegangen ist, wird nicht zurückgeholt', async () => {
  lobby.erstelleEinladung({ art: 'klassisch', n: 5, start: 0, zeit: 0, zoom: false });
  geheZu('shop');
  await ruhe();
  assert.equal(route(), 'shop');
  assert.equal(lobby.lobbyLager.lies().arbeit, null);
});

test('Scheitert das Erstellen, bleibt der Bildschirm mit dem Grund', async () => {
  dienste({ erstelle: scheitere('kein-netz') });
  lobby.erstelleEinladung({ art: 'klassisch', n: 5, start: 0, zeit: 0, zoom: false });
  await ruhe();
  assert.equal(lobby.lobbyLager.lies().fehler, 'kein-netz');
  geheZu('shop');
  geheZu('menue');
  assert.equal(lobby.lobbyLager.lies().fehler, null);
});

test('Zurückziehen fragt nach und führt ins Menü', async () => {
  onlineLager.setze({ offen: 'p1', laufend: { p1: partie() } });
  geheZu('einladung');
  lobby.fragZurueckziehen('p1');
  assert.deepEqual(aufrufe, []);
  dialogLager.lies().frage?.danach?.();
  await ruhe();
  assert.deepEqual(aufrufe, ['ziehZurueck p1']);
  assert.equal(route(), 'menue');
});

test('Teilen nimmt das Menü des Geräts, sonst die Zwischenablage', async () => {
  await lobby.teileLink('T7K4');
  assert.deepEqual(kopiert, [lobby.einladungslink('T7K4')]);
  assert.equal(lobby.lobbyLager.lies().kopiert, 'link');
  navi.share = async (x: { url: string }) => void geteilt.push(x);
  await lobby.teileLink('T7K4');
  assert.equal(geteilt[0].url, lobby.einladungslink('T7K4'));
  navi.share = () => Promise.reject(Object.assign(new Error(), { name: 'AbortError' }));
  await lobby.teileLink('T7K4');
  assert.equal(kopiert.length, 1);
  navi.share = () => Promise.reject(new Error('geht nicht'));
  await lobby.teileLink('T7K4');
  assert.equal(kopiert.length, 2);
  navi.clipboard = undefined;
  await lobby.kopiereCode('T7K4');
  assert.equal(lobby.lobbyLager.lies().kopiert, 'nein');
});

test('Angebote zur Revanche: laden, annehmen, ablehnen, verschwundene aufräumen', async () => {
  const angebot = { pid: 'p1', von: 'anna', am: 1 };
  onlineLager.setze({ angebote: { p1: angebot } });
  onlineLager.setze({ verbunden: true }); // lädt nicht noch einmal
  await ruhe();
  assert.deepEqual(aufrufe, ['sieheAn p1']);
  assert.equal(lobby.angebotLager.lies().zu.p1, EINLADUNG);
  lobby.lehneRevancheAb('p1');
  await ruhe();
  lobby.nimmRevancheAn('p1');
  await ruhe();
  assert.deepEqual(aufrufe.slice(1), ['lehneRevancheAb p1', 'tritBei p1']);
  assert.equal(route(), 'onlinepartie');

  dienste({ sieheAn: scheitere('code-abgelaufen') });
  geheZu('menue');
  aufrufe.length = 0;
  onlineLager.setze({ angebote: { p9: { ...angebot, pid: 'p9' } } });
  await ruhe();
  assert.deepEqual(aufrufe, ['lehneRevancheAb p9']);
});

test('Das Formular ergibt den Wunsch, Zufall ist schon entschieden', async () => {
  einrichten.waehleModus('blind');
  einrichten.setzeFormular({ sp: 3, mitzeit: true, sek: '25', gewertet: true, zoom: true });
  const f = () => einrichten.formularLager.lies().f!;
  const gelost = new Set(Array.from({ length: 60 }, () => einrichten.wunschAus(f()).start));
  assert.deepEqual([...gelost].sort(), [0, 1]);
  einrichten.setzeFormular({ ausgelost: false, start: 1 });
  assert.deepEqual(einrichten.wunschAus(f()), {
    art: 'blind',
    n: 5,
    start: 1,
    zeit: 25,
    zoom: true,
  });
  einrichten.schickeFormularAb();
  await ruhe();
  assert.deepEqual(aufrufe, ['erstelle']);
  assert.equal(route(), 'einladung');
});

test('Karten sagen, was zu tun ist', () => {
  const anna = { uid: 'anna', name: 'Anna', elo: 800 };
  const t = (mehr: Partial<Onlinepartie>, kopf?: Partial<Kopf>, weg = false) =>
    kartentitel(partie({ gegner: anna, ...mehr }, kopf), weg);
  assert.equal(t({ phase: 'spiel', dran: true }), 'Your turn');
  assert.equal(t({ phase: 'spiel' }), 'Anna to move');
  assert.equal(t({ phase: 'spiel', gegner: { ...anna, name: null } }), 'Deleted player to move');
  assert.equal(t({}), 'Invitation open');
  assert.equal(t({}, {}, true), 'Invitation expired');
  assert.equal(t({}, { fuer: 'anna' }), 'Rematch offered');
  assert.equal(t({ phase: 'einkauf', dran: true }), 'Choose your army');
  assert.equal(t({ phase: 'ende' }), 'Game over');
  assert.equal(t({ fehler: 'version' }), 'Update needed');
  assert.deepEqual([zeitProZug(10), zeitProZug(0)], ['10 s', '1 day']);
});

test('Der eigene Ausgang hängt von der eigenen Seite ab, Abgebrochenes zählt nicht', () => {
  const a = (ich: 0 | 1, sieger: -1 | 0 | 1, grund: 'figuren' | 'abbruch' = 'figuren') =>
    ausgangVon(
      partie({ ich, netz: { kopf: KOPF, zuege: [], ergebnis: { sieger, grund, am: 1 } } }),
    );
  assert.deepEqual([a(0, 0), a(1, 0), a(1, 1), a(0, -1)], ['s', 'n', 's', 'r']);
  assert.equal(a(0, -1, 'abbruch'), null);
});
