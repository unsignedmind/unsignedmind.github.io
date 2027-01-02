import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as engine from '../src/engine/index.js';
import { betrachteGegner, waehleFigur } from '../src/state/auswahl.ts';

// Heller Turm auf c3 (12), heller Bauer auf a1 (20), dunkler Bauer auf c5 (2), dunkler Turm auf a5 (0)
const g = engine.stellung(engine.feld(5), engine.liesFiguren('r1p9R7P4'));
const zs = engine.zuege(g);
const keine = { auswahl: null, blick: null };

test('Ein Tipp wählt an, ab, um oder zieht', () => {
  assert.deepEqual(waehleFigur(null, g, 12, zs), { auswahl: 12, zug: null });
  assert.deepEqual(waehleFigur(12, g, 12, zs), { auswahl: null, zug: null });
  assert.deepEqual(waehleFigur(12, g, 20, zs), { auswahl: 20, zug: null });
  assert.deepEqual(waehleFigur(12, g, 1, zs), { auswahl: null, zug: null });
  assert.equal(waehleFigur(12, g, 2, zs).zug?.to, 2);
});

test('Gegnerische Figuren lassen sich ansehen, Schlagen hat Vorrang', () => {
  assert.deepEqual(betrachteGegner(keine, g, 0, zs), {
    wahl: { auswahl: null, blick: 0 },
    fertig: true,
  });
  assert.equal(betrachteGegner({ auswahl: 12, blick: null }, g, 2, zs).fertig, false);
  // Blick beenden: auf leerem Feld fertig, auf eigener Figur geht es mit ihr weiter
  assert.deepEqual(betrachteGegner({ auswahl: null, blick: 0 }, g, 1, zs), {
    wahl: keine,
    fertig: true,
  });
  assert.equal(betrachteGegner({ auswahl: null, blick: 0 }, g, 12, zs).fertig, false);
  const rat = { m: zs.find((m) => m.from === 12)!, statt: null, stufe: 1 };
  assert.equal(betrachteGegner({ auswahl: null, blick: 0 }, g, 0, zs, { rat }).wahl.auswahl, 12);
});
