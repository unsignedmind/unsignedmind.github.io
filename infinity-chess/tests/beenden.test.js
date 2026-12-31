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

test('Ein vereinbartes Remis gilt als Remis und übersteht Kopie und Archiv', () => {
  spiele(2);
  engine.einigeRemis(state.partie.g);
  const remis = { sieger: -1, grund: 'einigung' };
  assert.deepEqual(engine.ende(engine.kopie(state.partie.g)), remis);
  archiv.archiviere();
  const p = JSON.parse(JSON.stringify(archiv.partien[0]));
  assert.equal(p.s, -1);
  assert.deepEqual(engine.ende(archiv.spieleNach(p).g), remis);
  const vorher = eloStand(O).r;
  zaehle();
  zaehle();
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
