import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Einstellung, Modus } from '../src/state/typen.ts';
import { baueBrowser } from './hilfen/browser.ts';

const browser = baueBrowser();
Object.assign(globalThis, {
  location: { hash: '' },
  history: { replaceState() {} },
  scrollTo() {},
  document: {
    hidden: false,
    addEventListener() {},
    documentElement: { style: { setProperty() {} }, classList: { toggle() {} } },
    head: { querySelector: () => null },
  },
});

const engine = await import('../src/engine/index.js');
const { botMax } = await import('../src/data/botelo.js');
const { findeWare } = await import('../src/data/shop.js');
const { geheZu, starteRouter } = await import('../src/router.ts');
const { routeLager } = await import('../src/state/route.ts');
const { armeeHaken, einrichtenHaken } = await import('../src/features/einrichten/route.ts');
const { wareHaken } = await import('../src/features/shop/route.ts');
const armee = await import('../src/features/einrichten/armee.ts');
const e = await import('../src/features/einrichten/einrichten.ts');
const shop = await import('../src/features/shop/shop.ts');
const { konto } = await import('../src/stand/konto.ts');
const { eloWerte } = await import('../src/stand/elo.ts');
const { aussehenLager } = await import('../src/ui/aussehen.ts');
const { anfangspartie, partieLager, setzePartie, setzeVorlieben, vorliebenLager } =
  await import('../src/state/partie.ts');

starteRouter({
  armee: armeeHaken,
  einrichten: einrichtenHaken,
  ware: wareHaken,
} as Parameters<typeof starteRouter>[0]);

const formular = () => {
  const { f } = e.formularLager.lies();
  assert.ok(f);
  return f;
};
const einkauf = () => {
  const { einkauf } = armee.einkaufLager.lies();
  assert.ok(einkauf);
  return einkauf;
};
const mitEinstellung = (o: Partial<Einstellung>) =>
  setzePartie({ o: { ...partieLager.lies().partie.o, ...o } });

beforeEach(() => {
  browser.speicher.clear();
  for (const l of [partieLager, vorliebenLager, e.formularLager, armee.einkaufLager, routeLager])
    l.zuruecksetzen();
  shop.shopLager.zuruecksetzen();
  konto.lade();
  eloWerte.lade();
});

test('Jeder Modus ergibt die Einstellungen aus dem Formular', () => {
  for (const art of ['klassisch', 'zufall', 'armee', 'blind', 'sonder'] as Modus[]) {
    e.waehleModus(art);
    assert.equal(routeLager.lies().route, 'einrichten');
    assert.deepEqual(e.einstellungAus(formular()), {
      sp: 1,
      art,
      n: 5,
      elo: 800,
      gewertet: false,
      start: 0,
      zeit: 0,
      hilfe: false,
      wahl: false,
      zoom: false,
    });
  }
});

test('Gewertet gibt es nur gegen den Bot, ohne Zeitlimit und Coach. Die Wahl bleibt gemerkt.', () => {
  e.waehleModus('klassisch');
  e.setzeFormular({ gewertet: true, mitzeit: true, hilfe: true, sek: '20' });
  let o = e.einstellungAus(formular());
  assert.deepEqual([o.gewertet, o.zeit, o.hilfe, o.wahl], [true, 0, false, true]);
  e.setzeFormular({ sp: 2 });
  o = e.einstellungAus(formular());
  assert.deepEqual([o.gewertet, o.zeit, o.hilfe], [false, 20, true]);
});

test('Sekunden gelten erst beim Lesen als 3 bis 300, die Knöpfe gehen in Fünfern', () => {
  assert.deepEqual(
    ['', 'x', '0', '1', '12.6', '999'].map(e.liesSekunden),
    [10, 10, 10, 3, 13, 300],
  );
  e.waehleModus('klassisch');
  const nach = (sek: string, um: 1 | -1) => {
    e.setzeFormular({ sek });
    e.aendereSekunden(um);
    return formular().sek;
  };
  assert.deepEqual(
    [nach('10', -1), nach('5', -1), nach('3', 1), nach('299', 1)],
    ['5', '3', '5', '300'],
  );
});

test('Das Zeitfeld ist nur gefragt, solange es gilt, sonst hält ein unzulässiger Wert nichts auf', () => {
  e.waehleModus('klassisch');
  e.setzeFormular({ mitzeit: true, sek: '999' });
  assert.equal(e.mitZeitlimit(formular()), true);
  e.setzeFormular({ gewertet: true });
  assert.equal(e.mitZeitlimit(formular()), false);
  e.setzeFormular({ gewertet: false, mitzeit: false });
  assert.equal(e.mitZeitlimit(formular()), false);
  e.schickeFormularAb();
  assert.equal(routeLager.lies().route, 'partie');
  assert.equal(partieLager.lies().partie.o.zeit, 0);
});

test('Ein anderes Brett bringt den Bot, der zur eigenen Elo dort passt', () => {
  eloWerte.aendere(() => ({
    'klassisch-7': { elo: 1290, best: 1290, s: 1, n: 0, r: 0, verlauf: [800, 1290] },
  }));
  e.waehleModus('klassisch');
  e.setzeFormular({ elo: 1600 });
  e.waehleGroesse(7);
  assert.equal(formular().elo, 1200);
  e.waehleGroesse(5);
  assert.equal(formular().elo, 800);
});

test('Nochmal übernimmt alles von der letzten Partie, auch einen Bot über dem Bereich', () => {
  mitEinstellung({ art: 'blind', n: 5, elo: 9999, start: 1, zeit: 30, wahl: true });
  e.nochmal();
  const f = formular();
  assert.deepEqual(
    [f.art, f.elo, f.start, f.mitzeit, f.sek, f.hilfe],
    ['blind', botMax('blind', 5), 1, true, '30', true],
  );
});

test('Nicht abgeschickte Eingaben bleiben stehen, eine Kachel füllt neu aus', () => {
  geheZu('einrichten');
  e.setzeFormular({ n: 7 });
  geheZu('menue');
  geheZu('einrichten');
  assert.equal(formular().n, 7);
  e.waehleModus('klassisch');
  assert.equal(formular().n, 5);
});

test('Abschicken merkt sich Zeit und Wertung, speichert aber noch nichts', () => {
  e.waehleModus('armee');
  e.setzeFormular({ gewertet: true, mitzeit: true, sek: '500' });
  e.schickeFormularAb();
  const { v } = vorliebenLager.lies();
  assert.deepEqual([v.sek, v.mitzeit, v.gewertet], [300, true, true]);
  assert.equal(browser.speicher.size, 0);
  assert.equal(routeLager.lies().route, 'armee');
});

test('Armeepreise: Der Ausgleich geht an die Seite, die nicht zuerst zieht', () => {
  const o = { ...anfangspartie().o, art: 'armee', n: 5, sp: 2, start: 0 } as const;
  assert.equal(
    armee.preis([0, 1, 1, 1, 1, 1]),
    engine.PREIS.slice(1).reduce((a, x) => a + x, 0),
  );
  armee.beginneEinkauf(o);
  assert.equal(einkauf().geld, engine.BUDGET[5]);
  armee.schliesseEinkaufAb();
  assert.equal(einkauf().q, 1);
  assert.equal(einkauf().geld, engine.BUDGET[5] + engine.KOMP.armee[5]);
  assert.deepEqual(vorliebenLager.lies().v.armeen, { '5-0': engine.SATZ[5] });
});

test('Gekauft wird nur, was Punkte und Platz hergeben, mindestens drei Figuren', () => {
  armee.beginneEinkauf({ ...anfangspartie().o, art: 'armee' });
  for (let t = 1; t <= 5; t++) while (einkauf().h[t]) armee.aendereAnzahl(t, -1);
  assert.equal(armee.kassenstand(einkauf()).genug, false);
  while (armee.kassenstand(einkauf()).darfKaufen(1)) armee.aendereAnzahl(1, 1);
  const k = armee.kassenstand(einkauf());
  assert.ok(k.genug && k.frei >= 0 && (k.voll || k.frei < engine.PREIS[1]));
  for (let i = 0; i < 50; i++) {
    armee.waehleZufaelligeArmee();
    assert.ok(armee.kassenstand(einkauf()).frei >= 0);
  }
});

test('Ein zu teurer oder kaputter letzter Einkauf weicht dem üblichen Satz', () => {
  const o = { ...anfangspartie().o, art: 'armee' } as const;
  for (const alt of [[0, 0, 0, 0, 0, 99], 'kaputt', [1]]) {
    setzeVorlieben({ armeen: { '5-0': alt as number[] } });
    armee.beginneEinkauf(o);
    assert.deepEqual(einkauf().h, engine.SATZ[5]);
  }
});

test('Ohne Einkauf und ohne Ware führen die Adressen eine Stufe höher', () => {
  geheZu('armee');
  assert.equal(routeLager.lies().route, 'einrichten');
  geheZu('ware');
  assert.equal(routeLager.lies().route, 'shop');
});

const katzen = findeWare('figuren', 'katzen');
assert.ok(katzen);

test('Die Vorschau zeigt die Ware und verschwindet beim Verlassen', () => {
  shop.oeffneWare(katzen);
  assert.equal(aussehenLager.lies().figuren, 'katzen');
  geheZu('shop');
  assert.equal(aussehenLager.lies().figuren, 'original');
  assert.equal(shop.shopLager.lies().ware, null);
});

test('Kaufen zieht den Preis einmal ab und stellt gleich ein', () => {
  konto.aendere((k) => ({ ...k, stand: katzen.preis + 7 }));
  shop.oeffneWare(katzen);
  shop.drueckeWarenknopf();
  assert.equal(konto.lies().stand, 7);
  assert.equal(shop.shopLager.lies().frisch, true);
  geheZu('shop');
  assert.equal(aussehenLager.lies().figuren, 'katzen');
  shop.oeffneWare(katzen);
  shop.drueckeWarenknopf(); // aktiv: damit spielen
  assert.equal(routeLager.lies().route, 'einrichten');
  assert.equal(konto.lies().stand, 7);
});

test('Kronen aus einem anderen Tab gehen beim Kauf nicht verloren und lassen sich nicht doppelt ausgeben', () => {
  konto.aendere((k) => ({ ...k, stand: katzen.preis }));
  const imSpeicher = () => JSON.parse(browser.speicher.get('infinity-kronen') ?? '{}');
  // Der andere Tab verdient, ohne dass das storage-Ereignis hier schon da ist
  browser.speicher.set(
    'infinity-kronen',
    JSON.stringify({ ...imSpeicher(), stand: katzen.preis + 30 }),
  );
  shop.oeffneWare(katzen);
  shop.drueckeWarenknopf();
  assert.equal(imSpeicher().stand, 30);
  // Der andere Tab hat alles ausgegeben
  konto.aendere((k) => ({ ...k, stand: 5000, gekauft: [] }));
  browser.speicher.set('infinity-kronen', JSON.stringify({ ...imSpeicher(), stand: 1 }));
  shop.drueckeWarenknopf();
  assert.equal(imSpeicher().stand, 1);
  assert.deepEqual(imSpeicher().gekauft, []);
});
