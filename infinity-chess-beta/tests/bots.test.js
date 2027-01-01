import assert from 'node:assert/strict';
import { test } from 'node:test';

globalThis.location = { pathname: '/infinity-chess/' };
globalThis.localStorage = { getItem: () => null, setItem() {} };

const engine = await import('../src/engine/index.js');
const { BOT_ELO, BOT_MIN, BOT_SCHRITT, botMax } = await import('../src/data/botelo.js');
const { BOTS, botVon } = await import('../src/data/bots.js');
const { SPRUECHE } = await import('../src/data/sprueche.js');
const { ereignis, waehleSpruch } = await import('../src/features/partie/spruch.js');

const MINDESTENS = {
  beginn: 2,
  ruhig: 20,
  schlaegt: 4,
  rand: 3,
  verlust: 4,
  dame: 2,
  sieg: 2,
  niederlage: 2,
  remis: 2,
};

test('Zu jedem Elo-Schritt gibt es genau einen Bot', () => {
  const max = Math.max(
    ...Object.keys(BOT_ELO).flatMap((art) => [5, 6, 7].map((n) => botMax(art, n))),
  );
  const schritte = [];
  for (let elo = BOT_MIN; elo <= max; elo += BOT_SCHRITT) schritte.push(elo);
  assert.deepEqual(
    BOTS.map((b) => b.elo),
    schritte,
  );
  assert.equal(new Set(BOTS.map((b) => b.name)).size, BOTS.length);
});

test('Zu zweit und in alten Partien ohne Elo gibt es keinen Bot mit Namen', () => {
  assert.equal(botVon({ sp: 1, elo: 1600 }).name, 'Grimm');
  assert.equal(botVon({ sp: 2, elo: 1600 }), undefined);
  assert.equal(botVon({ sp: 1, level: 2 }), undefined);
});

test('Jeder Bot hat genug verschiedene Sprüche, kurz genug für die Leiste', () => {
  assert.deepEqual(
    Object.keys(SPRUECHE),
    BOTS.map((b) => b.name),
  );
  for (const [name, je] of Object.entries(SPRUECHE)) {
    assert.deepEqual(Object.keys(je), Object.keys(MINDESTENS), name);
    for (const [was, liste] of Object.entries(je))
      assert.ok(liste.length >= MINDESTENS[was], `${name}: ${was}`);
    const alle = Object.values(je).flat();
    for (const sprache of [0, 1]) {
      assert.equal(new Set(alle.map((s) => s[sprache])).size, alle.length, name);
      for (const s of alle) assert.ok(s[sprache] && s[sprache].length <= 42, s[sprache]);
    }
  }
});

test('Ein Spruch wiederholt sich erst, wenn alle dran waren, und nie direkt hintereinander', () => {
  const gesagt = Array.from({ length: 200 }, () => waehleSpruch('Piep', 'ruhig'));
  for (let i = 0; i < 200; i += 20) assert.equal(new Set(gesagt.slice(i, i + 20)).size, 20);
  assert.ok(gesagt.every((s, i) => s !== gesagt[i - 1]));
});

// Partie aus Figuren {Feld: Art}, dunkel negativ, dann die Züge [von, nach]
function partie(figuren, turn, ...zuege) {
  const g = engine.neu({ n: 5 });
  g.hand = engine.leereHaende();
  g.b = g.b.map((_, i) => figuren[i] || 0);
  g.turn = turn;
  const p = { g, hist: [], letzt: null, weg: [[], []] };
  for (const [from, to] of zuege) {
    const m = engine.zuege(g).find((x) => x.from === from && x.to === to);
    assert.ok(m, `${from} -> ${to}`);
    p.hist.push({ g: engine.kopie(g), letzt: p.letzt, weg: p.weg.map((w) => w.slice()) });
    if (g.b[to]) p.weg[g.b[to] < 0 ? 1 : 0].push(Math.abs(g.b[to]));
    engine.mach(g, m);
    p.letzt = { from, to, t: m.t };
  }
  return p;
}

// Turm des Bots auf 7 (Reihe 1, Spalte 2), eigene Figuren unten
const FIGUREN = { 7: -4, 5: -2, 17: 1, 21: 4, 23: 3 };

test('Das Ereignis passt zum Zug des Bots', () => {
  assert.equal(ereignis(partie(FIGUREN, 1)), 'beginn');
  assert.equal(ereignis(partie(FIGUREN, 1, [7, 8])), 'ruhig');
  assert.equal(ereignis(partie(FIGUREN, 1, [7, 17])), 'schlaegt');
  // Nach oben hinaus und unten wieder herein
  assert.equal(ereignis(partie({ ...FIGUREN, 22: 1 }, 1, [7, 22])), 'rand');
  // Zur Dame wird ein Bauer erst, wenn er über die letzte Reihe hinauszieht
  assert.equal(ereignis(partie({ ...FIGUREN, 15: -1 }, 1, [15, 20])), 'ruhig');
  assert.equal(ereignis(partie({ ...FIGUREN, 20: -1 }, 1, [20, 0])), 'dame');
});

test('Nach einem Zug des Spielers schweigt der Bot, sein Verlust kommt mit der Antwort', () => {
  const figuren = { ...FIGUREN, 11: -1 };
  assert.equal(ereignis(partie(figuren, 0, [21, 11])), null);
  assert.equal(ereignis(partie(figuren, 0, [21, 11], [7, 8])), 'verlust');
  // Schlägt er selbst, geht das vor
  assert.equal(ereignis(partie(figuren, 0, [21, 11], [7, 17])), 'schlaegt');
});

test('Am Ende sagt der Bot etwas zum Ergebnis', () => {
  for (const [p, was] of [
    [0, 'sieg'],
    [1, 'niederlage'],
  ]) {
    const q = partie(FIGUREN, 0);
    engine.gibAuf(q.g, p);
    assert.equal(ereignis(q), was);
  }
  const q = partie(FIGUREN, 0);
  engine.einigeRemis(q.g);
  assert.equal(ereignis(q), 'remis');
});
