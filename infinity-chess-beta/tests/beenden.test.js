import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { baueBrowser } from './hilfen/browser.ts';

baueBrowser();

const engine = await import('../src/engine/index.js');
const { hatZuege } = await import('../src/state/abfragen.ts');
const { aufgegeben, nachZug, remisVereinbart } = await import('../src/state/stellung.ts');
const { archiv, archiviere, spieleNach } = await import('../src/stand/archiv.ts');
const { statistik, zaehle } = await import('../src/stand/statistik.ts');
const { eloStand } = await import('../src/stand/elo.ts');

const O = { sp: 1, art: 'klassisch', n: 5, elo: 800, gewertet: true, start: 0, zeit: 0 };

let partie;

// Stellt eine Partie auf und spielt so viele Züge
function spiele(zuege) {
  while (engine.setzen(partie.g) || zuege-- > 0) {
    const { g, letzt, weg, hist } = partie;
    const m = engine.zuege(g)[0];
    partie = {
      ...partie,
      hist: [...hist, { g, letzt, weg }],
      g: nachZug(g, m),
      letzt: m.from === -2 ? null : m,
    };
  }
}

beforeEach(() => {
  partie = {
    g: engine.neu({ n: 5 }),
    o: O,
    hist: [],
    letzt: null,
    weg: [[], []],
    da: true,
  };
});

test('Wer aufgibt, verliert, auch beim Aufstellen', () => {
  for (const p of [0, 1]) {
    const g = engine.neu({ n: 5 });
    assert.equal(engine.ende(g), null);
    engine.gibAuf(g, p);
    assert.deepEqual(engine.ende(g), { sieger: 1 - p, grund: 'aufgabe' });
  }
});

test('Eine Kopie und der gespeicherte Stand behalten die Aufgabe', () => {
  const g = engine.neu({ n: 5 });
  assert.equal(engine.ende(engine.kopie(g)), null);
  assert.equal(engine.ende(JSON.parse(JSON.stringify(engine.kopie(g)))), null);
  engine.gibAuf(g, 0);
  assert.equal(engine.ende(engine.kopie(g)).grund, 'aufgabe');
  assert.equal(engine.ende(JSON.parse(JSON.stringify(g))).grund, 'aufgabe');
});

test('Das Archiv spielt eine aufgegebene Partie bis zur Aufgabe nach', () => {
  spiele(2);
  partie = { ...partie, g: aufgegeben(partie.g, 0) };
  partie = archiviere(partie);
  const p = JSON.parse(JSON.stringify(archiv.lies()[0])),
    q = spieleNach(p);
  assert.equal(p.z.length, 2);
  assert.deepEqual(q.g.b, partie.g.b);
  assert.deepEqual(engine.ende(q.g), { sieger: 1, grund: 'aufgabe' });
  assert.ok(q.hist.every((h) => !engine.ende(h.g)));
  // Einträge aus der Zeit davor haben das Feld nicht
  delete p.auf;
  assert.equal(engine.ende(spieleNach(p).g), null);
});

test('Ohne Zug nach dem Aufstellen kommt eine Aufgabe nicht ins Archiv', () => {
  const vorher = archiv.lies().length;
  spiele(0);
  partie = { ...partie, g: aufgegeben(partie.g, 0) };
  partie = archiviere(partie);
  assert.equal(archiv.lies().length, vorher);
  assert.equal(hatZuege(partie), false);
});

test('Eine aufgegebene gewertete Partie kostet genau einmal Elo', () => {
  const vor = eloStand(O).elo;
  spiele(2);
  partie = { ...partie, g: aufgegeben(partie.g, 0) };
  partie = zaehle(partie);
  const { elo, n } = eloStand(O);
  assert.ok(elo < vor);
  assert.equal(n, 1);
  assert.equal(partie.kronen, null);
  partie = zaehle(partie);
  assert.deepEqual([eloStand(O).elo, eloStand(O).n, statistik.lies().elo.n], [elo, 1, 1]);
});

test('Ein vereinbartes Remis gilt als Remis und übersteht Kopie und Archiv', () => {
  spiele(2);
  partie = { ...partie, g: remisVereinbart(partie.g) };
  const remis = { sieger: -1, grund: 'einigung' };
  assert.deepEqual(engine.ende(engine.kopie(partie.g)), remis);
  partie = archiviere(partie);
  const p = JSON.parse(JSON.stringify(archiv.lies()[0]));
  assert.equal(p.s, -1);
  assert.deepEqual(engine.ende(spieleNach(p).g), remis);
  const vorher = eloStand(O).r;
  partie = zaehle(partie);
  partie = zaehle(partie);
  assert.equal(eloStand(O).r, vorher + 1);
});

test('Der Bot nimmt Remis nur nach ruhigen Zügen an und wenn er nicht besser steht', () => {
  // Felder auf 5 × 5, positiv Hell, negativ Dunkel
  const stelle = (figuren) => {
    const b = Array(25).fill(0);
    for (const [s, x] of Object.entries(figuren)) b[s] = x;
    return engine.stellung(engine.feld(5), b);
  };
  const antwort = (g, quiet) => engine.remisAntwort({ ...g, quiet }, 100);
  const vorn = stelle({ 20: 5, 21: 4, 22: 1, 2: -1, 4: -1 }),
    hinten = stelle({ 20: 1, 22: 1, 2: -5, 3: -4, 4: -4 });
  assert.equal(antwort(vorn, 0), 'frueh');
  assert.equal(antwort(vorn, engine.RUHE_FUER_REMIS - 1), 'frueh');
  assert.equal(antwort(vorn, engine.RUHE_FUER_REMIS), 'ja');
  assert.equal(antwort(hinten, engine.RUHE_FUER_REMIS), 'besser');
  // Beim Auszählen gewänne der Bot
  assert.equal(antwort({ ...vorn, max: [6, 2] }, engine.RUHE_FUER_REMIS), 'besser');
});
