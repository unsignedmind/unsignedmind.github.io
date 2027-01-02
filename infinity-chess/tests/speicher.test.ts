import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Partie } from '../src/state/typen.ts';
import { baueBrowser, type Browser } from './hilfen/browser.ts';

let browser: Browser = baueBrowser();
const engine = await import('../src/engine/index.js');
const { hoereAufAndereTabs } = await import('../src/state/speicher.ts');
const { anfangspartie, partieLager, sichern, vorliebenLager } =
  await import('../src/state/partie.ts');
const { nachZug } = await import('../src/state/stellung.ts');
const start = await import('../src/stand/start.ts');
const { archiv } = await import('../src/stand/archiv.ts');
const { konto, kaufe, belohneRaetsel, gewaehlt } = await import('../src/stand/konto.ts');
const { eloStand, eloWerte } = await import('../src/stand/elo.ts');
const { statistik } = await import('../src/stand/statistik.ts');
const { erfolgsstand, pruefeDauer, stufeVon } = await import('../src/stand/erfolge.ts');
const { lernstand, merkeFertig, merkeSerie } = await import('../src/stand/lernen.ts');
const { loesungen, merkeLoesung } = await import('../src/stand/raetsel.ts');
const { WAREN } = await import('../src/data/shop.js');
const { startguthaben } = await import('../src/lib/kronen.js');

const lade = (inhalt: Record<string, unknown> = {}) => {
  browser = baueBrowser(inhalt);
  partieLager.zuruecksetzen();
  vorliebenLager.zuruecksetzen();
  start.ladeStaende();
};
const gespeichert = (k: string) => JSON.parse(browser.speicher.get(k) ?? 'null');
const KRONEN = {
  stand: 900,
  gekauft: [],
  brett: 'rosa',
  figuren: 'original',
  app: 'beere',
  tag: 1,
  siege: 2,
  raetsel: 3,
};

beforeEach(() => lade());

// Partie nach dem Aufstellen und einigen Zügen, am Ende aufgegeben
function gespielt(zuege: number): Partie {
  let p: Partie = { ...anfangspartie(), da: true };
  while (engine.setzen(p.g) || zuege-- > 0) {
    const m = engine.zuege(p.g)[0];
    p = {
      ...p,
      hist: [...p.hist, { g: p.g, letzt: p.letzt, weg: p.weg }],
      g: nachZug(p.g, m),
      letzt: m.from === -2 ? null : m,
    };
  }
  return p;
}

test('Ein neuer Spieler hinterlässt beim Start keine Spur', () => {
  start.holeErfolgeNach();
  start.ladeSpielstand();
  assert.equal(browser.speicher.size, 0);
  assert.equal(partieLager.lies().partie.da, false);
  assert.equal(vorliebenLager.lies().v.warn, true);
});

test('Partie und Vorlieben liegen wie bisher zusammen und kommen getrennt zurück', () => {
  const p = gespielt(3);
  lade({ 'infinity-schach-2': { ...p, koord: false, armeen: { '5-0': [1] }, spaeter: 7 } });
  start.ladeSpielstand();
  const { partie } = partieLager.lies();
  assert.deepEqual(partie.hist, JSON.parse(JSON.stringify(p.hist)));
  assert.equal('koord' in partie, false);
  assert.deepEqual(vorliebenLager.lies().v, { koord: false, armeen: { '5-0': [1] } });
  sichern();
  const neu = gespeichert('infinity-schach-2');
  assert.equal(neu.spaeter, 7); // unbekannte Felder bleiben
  assert.equal(neu.koord, false);
  assert.deepEqual(neu.g, JSON.parse(JSON.stringify(p.g)));
});

test('Ein Stand ohne Verlauf bleibt spielbar, ein unbrauchbarer wird ersetzt', () => {
  const { g, o } = gespielt(2);
  lade({ 'infinity-schach-2': { g, o } });
  start.ladeSpielstand();
  assert.deepEqual(partieLager.lies().partie.hist, []);
  assert.deepEqual(partieLager.lies().partie.g, JSON.parse(JSON.stringify(g)));
  for (const kaputt of [
    5,
    'x',
    [],
    { g: {}, o: {} },
    { g: { ...g, b: [1] }, o },
    { g, o: { sp: 1, art: 'neu', n: 5 } },
    { g: { ...g, hand: 1 }, o },
  ]) {
    lade({ 'infinity-schach-2': kaputt });
    start.ladeSpielstand();
    assert.equal(partieLager.lies().partie.da, false, JSON.stringify(kaputt));
    assert.equal(partieLager.lies().partie.g.b.length, 25);
  }
});

test('Kaputte Zusätze einer sonst brauchbaren Partie fallen weg, gute bleiben', () => {
  const { g, o } = gespielt(2);
  lade({ 'infinity-schach-2': { g, o, aus: {}, erfolge: {} } });
  start.ladeSpielstand();
  assert.equal(partieLager.lies().partie.aus, undefined);
  assert.equal(partieLager.lies().partie.erfolge, undefined);
  for (const erfolge of [null, { neu: [], knapp: null }]) {
    lade({ 'infinity-schach-2': { g, o, aus: 'Du schlägst', erfolge } });
    start.ladeSpielstand();
    assert.equal(partieLager.lies().partie.aus, 'Du schlägst');
    assert.deepEqual(partieLager.lies().partie.erfolge, erfolge);
  }
});

test('Die erste Fassung wird übernommen', () => {
  const g = {
    b: Array(25).fill(0),
    turn: 0,
    start: 0,
    hand: [
      [0, 2, 1, 1, 1],
      [0, 3, 1, 1, 1],
    ],
    quiet: 0,
  };
  lade({ 'rundum-schach-1': { g, hist: [], letzt: null, modus: 2, warn: false } });
  start.ladeSpielstand();
  const { partie } = partieLager.lies();
  assert.equal(partie.o.sp, 2);
  assert.deepEqual(partie.g.hand[1], [0, 3, 1, 1, 1, 0]);
  assert.equal(vorliebenLager.lies().v.warn, false);
});

test('Eine beendete Partie ohne Archiv wird beim Start abgelegt, Erfolge werden nachgeholt', () => {
  const p = gespielt(4);
  const { da: _da, ...alt } = { ...p, g: { ...p.g, auf: 1 as const } };
  lade({ 'infinity-schach-2': alt });
  start.ladeSpielstand();
  assert.equal(archiv.lies().length, 1);
  assert.equal(gespeichert('infinity-partien')[0].id, partieLager.lies().partie.pid);
  assert.equal(partieLager.lies().partie.gezaehlt, true);

  const eintrag = { ...gespeichert('infinity-partien')[0], zurueck: false };
  lade({ 'infinity-partien': [eintrag], 'infinity-lernen': { best: { 0: 25 } } });
  start.holeErfolgeNach();
  assert.ok(erfolgsstand.lies().hat.blick);
  assert.ok(gespeichert('infinity-erfolge').hat.blick);

  // Das Strategie-Training zählt nicht
  lade({ 'infinity-lernen': { best: { 4: 9, strategie: 25 } } });
  start.holeErfolgeNach();
  assert.equal(erfolgsstand.lies().hat.blick, undefined);
});

test('Ein früher mit dem Strategie-Training verdienter „Scharfer Blick“ bleibt', () => {
  const blick = { stufe: 2, am: 5 };
  const lernen = { fertig: [], best: { strategie: 25 }, brett: 5 };
  lade({ 'infinity-lernen': lernen, 'infinity-erfolge': { hat: { blick }, reise: [] } });
  start.holeErfolgeNach();
  assert.equal(stufeVon('blick'), 2);
  assert.equal(pruefeDauer('blick', 12), null);
  assert.equal(stufeVon('blick'), 2);
  assert.deepEqual(gespeichert('infinity-erfolge').hat.blick, blick);
  assert.deepEqual(gespeichert('infinity-lernen'), lernen);
});

test('Kaputte Stände verhindern den Start nicht, brauchbare Teile bleiben', () => {
  for (const x of [5, 'x', [], [1], {}, { a: 1 }, { stand: 'viel', gekauft: 3, verlauf: 1 }]) {
    lade(
      Object.fromEntries(
        ['partien', 'raetsel', 'statistik', 'elo', 'kronen', 'lernen', 'erfolge'].map((k) => [
          'infinity-' + k,
          x,
        ]),
      ),
    );
    start.holeErfolgeNach();
    start.ladeSpielstand();
    assert.ok(Array.isArray(archiv.lies()));
    assert.ok(Number.isFinite(konto.lies().stand));
    assert.ok(Array.isArray(konto.lies().gekauft));
    assert.equal(gewaehlt('brett').art, 'brett');
    assert.equal(eloStand({ art: 'klassisch', n: 5 }).verlauf.length, 1);
    assert.deepEqual(lernstand.lies().fertig, []);
  }
  const p = gespielt(4);
  const gut = {
    id: 9,
    o: p.o,
    g: { f: p.g.f, b: p.g.b, turn: 0, start: 0, max: p.g.max },
    z: [0],
    s: 0,
  };
  lade({ 'infinity-partien': [null, { id: 1 }, gut, { ...gut, z: [[99, 1]] }] });
  assert.deepEqual(
    archiv.lies().map((x) => x.id),
    [9],
  );
  const eintrag = { elo: 900, best: 900, s: 1, n: 0, r: 0, verlauf: [800, 900] };
  lade({ 'infinity-elo': { 'klassisch-5': eintrag, 'armee-5': { elo: 1 } } });
  assert.deepEqual(Object.keys(eloWerte.lies()), ['klassisch-5']);
});

test('Das Startguthaben zählt alte Siege, ohne etwas zu schreiben', () => {
  lade({ 'infinity-statistik': { 1: { s: 2, n: 0, r: 0 }, elo: { s: 3, n: 1, r: 0, c: 0 } } });
  assert.equal(konto.lies().stand, startguthaben(5));
  assert.equal(statistik.lies().elo?.s, 3);
  assert.equal(browser.speicher.has('infinity-kronen'), false);
});

test('Zwei Tabs überschreiben sich nicht', () => {
  lade({ 'infinity-kronen': KRONEN });
  browser.speicher.set('infinity-kronen', JSON.stringify({ ...KRONEN, stand: 2000 }));
  assert.equal(konto.lies().stand, 900);
  const kronen = belohneRaetsel();
  assert.ok(kronen > 0);
  assert.equal(gespeichert('infinity-kronen').stand, 2000 + kronen);

  const beende = hoereAufAndereTabs();
  browser.speicher.set('infinity-kronen', JSON.stringify({ ...KRONEN, stand: 5 }));
  browser.melde('infinity-kronen');
  assert.equal(konto.lies().stand, 5);
  browser.speicher.clear();
  browser.melde(null);
  assert.equal(konto.lies().stand, startguthaben(0));
  beende();
});

test('Ist der Speicher gesperrt, gilt der Arbeitsspeicher', () => {
  lade({ 'infinity-kronen': KRONEN });
  browser.gesperrt = true;
  const ware = WAREN.find((w) => w.preis > 0 && w.preis < 300);
  assert.ok(ware);
  assert.equal(kaufe(ware), true);
  assert.equal(kaufe(ware), false);
  belohneRaetsel();
  assert.ok(konto.lies().stand > 900 - ware.preis);
  // Auch ein anderer Tab nimmt den Kauf nicht zurück
  const beende = hoereAufAndereTabs();
  browser.melde('infinity-kronen');
  assert.ok(konto.lies().gekauft.length);
  beende();
  assert.equal(gespeichert('infinity-kronen').stand, 900);
  browser.gesperrt = false;
  belohneRaetsel();
  assert.equal(gespeichert('infinity-kronen').stand, konto.lies().stand);
});

test('Nur Verbesserungen werden gemerkt', () => {
  merkeFertig('rand');
  merkeFertig('rand');
  merkeSerie(0, 4);
  merkeSerie(0, 3);
  assert.deepEqual(gespeichert('infinity-lernen'), { fertig: ['rand'], best: { 0: 4 }, brett: 5 });
  const r = { tag: 20000, typ: 'kurz', hilfe: 0, versuch: 1 } as const;
  assert.ok(merkeLoesung(r) > 0);
  assert.equal(merkeLoesung(r), 0);
  assert.deepEqual(Object.keys(loesungen.lies()), ['20000']);
});
