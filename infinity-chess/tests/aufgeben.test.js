import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

// Archiv und Statistik greifen beim Laden auf Adresse und Speicher zu
globalThis.location = { pathname: '/infinity-chess/' };
globalThis.localStorage = { getItem: () => null, setItem() {} };

const engine = await import('../src/engine/index.js');
const { hatZuege, state } = await import('../src/state/zustand.js');
const archiv = await import('../src/features/archiv/daten.js');
const { statistik, zaehle } = await import('../src/features/statistik/daten.js');
const { eloStand } = await import('../src/features/statistik/elo.js');

const O = { sp: 1, art: 'klassisch', n: 5, elo: 800, gewertet: true, start: 0, zeit: 0 };

// Stellt eine Partie auf und spielt so viele Züge
function spiele(zuege) {
  const { partie } = state;
  while (engine.setzen(partie.g) || zuege-- > 0) {
    partie.hist.push({ g: engine.kopie(partie.g), letzt: partie.letzt, weg: [[], []] });
    const m = engine.zuege(partie.g)[0];
    engine.mach(partie.g, m);
    partie.letzt = m.from === -2 ? null : m;
  }
}

beforeEach(() => {
  state.partie = {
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
  engine.gibAuf(state.partie.g, 0);
  archiv.archiviere();
  const p = JSON.parse(JSON.stringify(archiv.partien[0])),
    q = archiv.spieleNach(p);
  assert.equal(p.z.length, 2);
  assert.deepEqual(q.g.b, state.partie.g.b);
  assert.deepEqual(engine.ende(q.g), { sieger: 1, grund: 'aufgabe' });
  assert.ok(q.hist.every((h) => !engine.ende(h.g)));
  // Einträge aus der Zeit davor haben das Feld nicht
  delete p.auf;
  assert.equal(engine.ende(archiv.spieleNach(p).g), null);
});

test('Ohne Zug nach dem Aufstellen kommt eine Aufgabe nicht ins Archiv', () => {
  const vorher = archiv.partien.length;
  spiele(0);
  engine.gibAuf(state.partie.g, 0);
  archiv.archiviere();
  assert.equal(archiv.partien.length, vorher);
  assert.equal(hatZuege(state.partie), false);
});

test('Eine aufgegebene gewertete Partie kostet genau einmal Elo', () => {
  const vor = eloStand(O).elo;
  spiele(2);
  engine.gibAuf(state.partie.g, 0);
  zaehle();
  const { elo, n } = eloStand(O);
  assert.ok(elo < vor);
  assert.equal(n, 1);
  assert.equal(state.partie.kronen, null);
  zaehle();
  assert.deepEqual([eloStand(O).elo, eloStand(O).n, statistik.elo.n], [elo, 1, 1]);
});
