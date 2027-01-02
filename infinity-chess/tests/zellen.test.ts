import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baueBrowser } from './hilfen/browser.ts';

baueBrowser();
const engine = await import('../src/engine/index.js');
const { zellen } = await import('../src/ui/brett/zellen.ts');
const { setzeSprache } = await import('../src/i18n/sprache.ts');
setzeSprache('de');

// Heller Turm auf c3, dunkler Bauer auf c5
const g = engine.stellung(engine.feld(5), engine.liesFiguren('2p9R12'));
const feld = (l: ReturnType<typeof zellen>, s: number) => l.find((z) => z.s === s && !z.rand)!;

test('Das Brett hat einen halben Rand, die Übersicht drei Felder auf jeder Seite', () => {
  const nah = zellen(g, {}, false);
  const weit = zellen(g, {}, true);
  assert.equal(nah.length, 49);
  assert.equal(weit.length, 121);
  assert.equal(nah.filter((z) => !z.rand).length, 25);
  assert.equal(nah[0].klasse, 'f g o l');
  assert.equal(nah[0].s, 24); // oben links liegt das Feld unten rechts
  assert.equal(weit[0].klasse, 'f g ganz');
  assert.equal(weit[0].s, 12);
  assert.equal(feld(nah, 1).klasse, 'f d');
});

test('Namen nennen Feld, Figur und Markierung', () => {
  const l = zellen(g, { ziel: new Set([2]), droht: new Set([12]) }, false);
  assert.equal(feld(l, 2).name, 'c5, Bauer dunkel, mögliches Ziel');
  assert.equal(feld(l, 12).name, 'c3, Turm hell, bedroht');
  assert.equal(feld(l, 0).name, 'a5, leer');
  assert.equal(feld(l, 2).klasse, 'f ziel voll');
  assert.equal(feld(l, 12).klasse, 'f droht');
  assert.equal(l[0].name, '');
});

test('Verdeckte Figuren bleiben unsichtbar', () => {
  const l = zellen(g, { versteckt: 1, ziel: new Set([2]) }, false);
  assert.equal(feld(l, 2).figur, 0);
  assert.equal(feld(l, 2).klasse, 'f ziel');
  assert.equal(feld(l, 12).figur, 4);
});

test('In der Übersicht ist außen nur der direkte Weg markiert', () => {
  const ziel = new Set(engine.zuege(g).map((m) => m.to));
  const aussen = zellen(g, { wahl: 12, ziel }, true).filter(
    (z) => z.rand && z.klasse.includes('ziel'),
  );
  assert.ok(aussen.length);
  assert.ok(aussen.every((z) => z.r === 2 || z.c === 2));
});

test('Blick auf eine gegnerische Figur, Rat, Vergleich und letzter Zug', () => {
  const l = zellen(g, { blick: 2, rat: { from: 12, to: -1 }, statt: [3], letzt: null }, false);
  assert.match(feld(l, 2).klasse, / blick$/);
  assert.match(feld(l, 12).klasse, / rat$/);
  assert.match(feld(l, 3).klasse, / statt/);
  assert.ok(l.some((z) => z.klasse.includes('gzug')));
});
