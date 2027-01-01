import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STRATEGIEAUFGABEN } from '../src/data/strategieaufgaben.js';
import { STRATEGIEN } from '../src/data/strategielektionen.js';
import * as engine from '../src/engine/index.js';
import { trifft } from '../src/engine/uebung.js';

// Die Texte hängen an der Sprache und die am Speicher des Browsers
globalThis.location ??= { pathname: '/infinity-chess/', hash: '' };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { beginne, ziehe } = await import('../src/features/lernen/halten.js');
const { AUSWAHL, beurteile, entpacke, gemischt, nachZug, schlagAuf } =
  await import('../src/features/lernen/strategieaufgabe.js');
const { frageText, richtigText, schlechtText } =
  await import('../src/features/lernen/strategietext.js');

const alle = (art) => STRATEGIEAUFGABEN[art].map((x) => entpacke(art, x));
const ARTEN = Object.keys(STRATEGIEAUFGABEN).filter((x) => !['vorsprung', 'remis'].includes(x));
const erlaubt = (g, [von, nach]) => engine.zuege(g).some((m) => m.from === von && m.to === nach);
const gedeckt = (g, z) => g.b.some((x, s) => x < 0 && s !== z && trifft(g, s, z));

test('Stellungen und Pfeile der Lektionen stimmen', () => {
  assert.equal(new Set(STRATEGIEN.map((l) => l.id)).size, 8);
  for (const l of STRATEGIEN) {
    assert.ok(AUSWAHL[l.uebung], l.id);
    assert.equal(l.seiten.length, 2);
    for (const s of l.seiten) {
      assert.ok(s.beleg ?? l.beleg, l.id);
      for (const t of [s.text.de, s.text.en]) assert.equal(t.length, 2);
      if (!s.b) continue;
      const b = engine.liesFiguren(s.b);
      assert.equal(b.length, 25, s.b);
      const g = engine.stellung(engine.feld(5), b);
      for (const z of [...(s.gut ?? []), ...(s.schlecht ?? [])]) assert.ok(erlaubt(g, z), s.b);
      if (s.antwort) assert.ok(erlaubt(nachZug({ g }, s.schlecht[0]), s.antwort), s.b);
    }
  }
});

test('Jeder benotete Zug ist erlaubt, jede Antwort des Gegners auch', () => {
  for (const art of ARTEN)
    for (const a of alle(art)) {
      const id = `${art} ${a.g.b}`;
      assert.equal(a.g.b.length, 25, id);
      assert.ok(a.gut.length && a.schlecht.size, id);
      for (const z of a.gut) assert.equal(beurteile(a, ...z), 'gut', id);
      for (const [k, antwort] of a.schlecht) {
        const zug = art === 'setzen' ? [-1, +k.split('-').at(-1)] : k.split('-').map(Number);
        assert.equal(beurteile(a, ...zug), 'schlecht', id);
        assert.ok(erlaubt(nachZug(a, zug), antwort), `${id} ${k}`);
      }
    }
});

test('Was die Erklärungen behaupten, gilt in jeder Aufgabe', () => {
  for (const art of ['schau', 'stark', 'falle'])
    for (const a of alle(art)) {
      assert.equal(new Set(a.gut.map((z) => z[1])).size, 1);
      for (const z of a.gut) assert.ok(a.g.b[z[1]] < 0 && !gedeckt(nachZug(a, z), z[1]));
      assert.equal(beurteile(a, ...schlagAuf(a, a.gut[0][1])), 'gut');
    }
  for (const a of alle('umwandeln')) {
    const g = nachZug(a, a.gut[0]);
    assert.ok(g.b[a.gut[0][1]] === 5 && !gedeckt(g, a.gut[0][1]));
  }
  for (const a of alle('laufen')) assert.equal(a.schlecht.get(a.bauer.join('-'))[1], a.bauer[1]);
  for (const a of alle('stellen')) {
    assert.ok(engine.zuege(a.g).some((m) => a.g.b[m.to] < 0));
    for (const [von, nach] of a.gut) {
      const ziele = engine.gabel(a.g, { from: von, to: nach, t: a.g.b[von] });
      assert.ok(!a.g.b[nach] && ziele.length > 1);
    }
  }
  for (const a of alle('hinten'))
    for (const [von, nach] of a.gut) {
      const m = { from: von, to: nach, t: a.g.b[von] };
      assert.ok(a.g.b[nach] < 0 && engine.raender(5, von, engine.weglauf(a.g, m)).length);
    }
});

test('Beim Turm stehen ein gutes und zwei schlechte Felder zur Wahl', () => {
  for (let i = 0; i < 50; i++)
    for (const a of AUSWAHL.setzen().slice(1)) {
      assert.equal(new Set(a.felder).size, 3);
      assert.equal(a.felder.filter((s) => beurteile(a, -1, s) === 'gut').length, 1);
      assert.ok(a.felder.some((s) => a.schlecht.get(`-1-${s}`)?.[1] === s));
    }
});

test('Jede Lektion hat genug Aufgaben, und zu allen gibt es Texte', () => {
  for (const [name, hole] of Object.entries(AUSWAHL))
    for (let i = 0; i < 20; i++)
      assert.equal(hole().length, ['halten', 'remis'].includes(name) ? 1 : 4, name);
  for (let i = 0, art; i < 200; i++) {
    const a = gemischt(art);
    assert.notEqual(a.art, art);
    art = a.art;
    const schlecht = [...a.schlecht.keys()].map((k) =>
      art === 'setzen' ? [-1, +k.split('-').at(-1)] : k.split('-').map(Number),
    );
    for (const t of [
      frageText(a),
      richtigText(a, a.gut[0]),
      ...schlecht.map((z) => schlechtText(a, z)),
    ]) {
      assert.equal(t.length, 2);
      assert.ok(!/undefined|null/.test(t.join()), t.join());
    }
  }
});

test('Vorsprung und Remis lassen sich gegen den Bot halten', () => {
  for (const a of [...alle('vorsprung').slice(0, 3), ...alle('remis').slice(0, 3)]) {
    const s = beginne(a);
    while (!s.ergebnis) {
      const m = engine.beste(s.g, 1, null, 300).liste[0];
      ziehe(s, m.from);
      ziehe(s, m.to);
      assert.ok(s.zuege <= 4);
    }
    assert.equal(s.ergebnis, 'gut');
  }
});
