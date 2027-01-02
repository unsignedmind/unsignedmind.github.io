import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { Einstellung, Partie } from '../src/state/typen.ts';
import { auftraege, seite, vor } from './hilfen/spieltisch.ts';

const engine = await import('../src/engine/index.js');
const { partieLager, setzePartie } = await import('../src/state/partie.ts');
const { tischLager } = await import('../src/state/tisch.ts');
const { uhrLager } = await import('../src/state/uhr.ts');
const { routeLager } = await import('../src/state/route.ts');
const { dialogLager, oeffne, schliesse } = await import('../src/state/dialog.ts');
const { brichAb, weiter, ziehe } = await import('../src/features/partie/ablauf.ts');
const { tippePartie } = await import('../src/features/partie/tippen.ts');

const O: Einstellung = {
  sp: 1,
  art: 'klassisch',
  n: 5,
  elo: 800,
  start: 0,
  zeit: 10,
  hilfe: false,
};
const partie = (): Partie => partieLager.lies().partie;
const uhr = () => uhrLager.lies();
const MITTE = Array.from({ length: 25 }, (_, i) => ({ 20: 4, 21: 3, 22: 1, 2: -4, 3: -3 })[i] ?? 0);
const stelleHin = (o: Partial<Einstellung> = {}, mehr: Partial<Partie> = {}) =>
  setzePartie({
    g: engine.stellung(engine.feld(5), MITTE),
    o: { ...O, ...o },
    hist: [],
    da: true,
    bereit: true,
    ...mehr,
  });

beforeEach(async () => {
  brichAb();
  await vor(1000);
  auftraege.length = 0;
  seite.hidden = false;
  for (const l of [partieLager, tischLager, dialogLager]) l.zuruecksetzen();
  routeLager.setze({ route: 'partie' });
});

test('Die Uhr steht bei Menü, Dialog und verstecktem Fenster und holt nichts nach', async () => {
  stelleHin();
  weiter();
  await vor(2000);
  assert.equal(uhr().restMs, 8000);
  const pausen: [() => void, () => void][] = [
    [() => routeLager.setze({ route: 'menue' }), () => routeLager.setze({ route: 'partie' })],
    [() => oeffne('opt'), () => schliesse('opt')],
    [() => oeffne('frage'), () => schliesse('frage')],
    [() => oeffne('neues'), () => schliesse('neues')],
    [() => void (seite.hidden = true), () => void (seite.hidden = false)],
  ];
  for (const [an, aus] of pausen) {
    an();
    await vor(60000);
    assert.equal(uhr().restMs, 8000);
    aus();
  }
  await vor(1000);
  assert.equal(uhr().restMs, 7000);
  oeffne('erfolg'); // hält nicht an
  await vor(1000);
  assert.equal(uhr().restMs, 6000);
});

// Spielt jeden Zug durch, den der Zufall wählen kann. Einer davon schlägt die vorletzte Figur und beendet die Partie.
test('Nach Ablauf zieht der Zufall, dann ist der Bot dran und die Uhr steht', async (t) => {
  let wert = 0;
  t.mock.method(Math, 'random', () => wert);
  stelleHin();
  const { g } = partie();
  const zuege = engine.zuege(g);
  let beendet = 0;
  for (const [i, m] of zuege.entries()) {
    brichAb();
    auftraege.length = 0;
    stelleHin({}, { g });
    weiter();
    wert = (i + 0.5) / zuege.length;
    await vor(10000);
    const name = `${m.from} -> ${m.to}`;
    assert.equal(partie().hist.length, 1, name);
    assert.deepEqual([partie().letzt?.from, partie().letzt?.to], [m.from, m.to], name);
    assert.match(partie().aus ?? '', /^(Zeit abgelaufen|Time's up)/, name);
    assert.equal(uhr().laeuft, false, name);
    const ende = !!engine.ende(partie().g);
    if (ende) beendet++;
    assert.deepEqual(
      auftraege.map((a) => a.fn),
      ende ? [] : ['bot'],
      name,
    );
  }
  assert.equal(beendet, 1);
});

test('Nach Ablauf wird eine offene Vorschau gesetzt', async () => {
  const g = engine.neu({ n: 5, start: 1 });
  // Die erste eigene Figur steht schon, sonst liefe die Zeit noch nicht
  const b = g.b.with(24, 1);
  const hand = [g.hand[0].with(1, g.hand[0][1] - 1), g.hand[1]] as const;
  stelleHin({ hilfe: true }, { g: { ...g, b, hand } });
  weiter();
  assert.ok(uhr().laeuft);
  tippePartie(12);
  assert.equal(tischLager.lies().probe, 12);
  await vor(10000);
  assert.equal(partie().g.b[12], 4);
  assert.match(partie().aus ?? '', /Vorschau|preview/);
});

test('Beim Aufstellen läuft die Zeit erst ab der ersten eigenen Figur', () => {
  stelleHin({ sp: 2 }, { g: engine.neu({ n: 5, start: 1 }) });
  weiter();
  assert.equal(uhr().laeuft, false);
  ziehe(engine.zuege(partie().g)[0]);
  assert.equal(uhr().laeuft, true);
});

test('Der Vorlauf kommt einmal, pausiert wie die Uhr und hält auch den Bot auf', async () => {
  stelleHin({ start: 1 }, { g: engine.stellung(engine.feld(5), MITTE, 1), bereit: false });
  weiter();
  weiter();
  assert.equal(uhr().vorMs, 5000);
  await vor(3000);
  assert.equal(uhr().vorMs, 2000);
  oeffne('opt');
  await vor(9000);
  assert.equal(uhr().vorMs, 2000);
  schliesse('opt');
  assert.equal(auftraege.length, 0);
  await vor(2000);
  assert.equal(uhr().vorMs, null);
  assert.equal(partie().bereit, true);
  assert.equal(auftraege[0].fn, 'bot');
});

test('Abbruch im Vorlauf: Danach geschieht nichts mehr', async () => {
  stelleHin({}, { bereit: false });
  weiter();
  brichAb();
  await vor(6000);
  assert.equal(partie().bereit, false);
  assert.equal(uhr().vorMs, null);
});

test('Jeder Zug bekommt die volle Zeit', async () => {
  stelleHin({ sp: 2 });
  weiter();
  await vor(4000);
  assert.equal(uhr().restMs, 6000);
  ziehe(engine.zuege(partie().g)[0]);
  assert.equal(uhr().restMs, 10000);
});
