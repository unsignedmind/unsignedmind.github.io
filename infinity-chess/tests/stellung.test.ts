import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as engine from '../src/engine/index.js';
import { friereEin } from '../src/state/lager.ts';
import { aufgegeben, nachZug, ohneAufgabe, remisVereinbart } from '../src/state/stellung.ts';

test('Ziehen, Aufgeben und Remis lassen die alte Stellung stehen', () => {
  let g = friereEin(engine.neu({ n: 5 }));
  for (let i = 0; i < 30 && !engine.ende(g); i++) {
    const text = JSON.stringify(g);
    const m = engine.zuege(g)[0];
    const h = friereEin(nachZug(g, m));
    const wie = engine.kopie(g);
    engine.mach(wie, m);
    assert.deepEqual(h, wie);
    assert.equal(JSON.stringify(g), text);
    g = h;
  }
  assert.equal(engine.ende(aufgegeben(g, 0))?.grund, 'aufgabe');
  assert.equal(engine.ende(remisVereinbart(g))?.grund, 'einigung');
  assert.equal(engine.ende(ohneAufgabe(aufgegeben(g, 1))), engine.ende(g));
  assert.equal('auf' in ohneAufgabe(aufgegeben(g, 1)), false);
});

test('Auch Sonderfelder und die Auswertung kommen mit eingefrorenen Stellungen zurecht', () => {
  const g = friereEin(engine.neu({ n: 6, modus: 'sonder' }));
  assert.ok(engine.zuege(g).length);
  engine.folgen(g, engine.zuege(g)[0]);
  engine.merkmale([{ g, letzt: null }]);
});
