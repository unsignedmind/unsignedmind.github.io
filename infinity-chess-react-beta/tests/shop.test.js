import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { FIGUREN } from '../src/data/figuren.js';
import { DABEI, findeWare, schluessel, WAREN } from '../src/data/shop.js';
import { grundwert, lohn, startguthaben } from '../src/lib/kronen.js';

const sieg = { ausgang: 's', elo: 1200, gewertet: false, coach: false, siege: 1 };

test('Der schwächste Bot bringt 10 Kronen, jede Stufe 5 mehr', () => {
  assert.deepEqual([400, 600, 800, 2200].map(grundwert), [10, 15, 20, 55]);
});

test('Gewertet und erster Sieg am Tag bringen mehr, eine Niederlage nichts', () => {
  assert.equal(lohn(sieg).summe, 30);
  assert.equal(lohn({ ...sieg, gewertet: true, siege: 0 }).summe, 60);
  assert.equal(lohn({ ...sieg, ausgang: 'n', siege: 0 }), null);
});

test('Remis, Coach und viele Siege halbieren, zusammen aber nur einmal', () => {
  assert.equal(lohn({ ...sieg, ausgang: 'r', siege: 0 }).summe, 15);
  assert.equal(lohn({ ...sieg, coach: true }).summe, 15);
  assert.equal(lohn({ ...sieg, siege: 4 }).summe, 30);
  assert.equal(lohn({ ...sieg, siege: 5 }).summe, 15);
  assert.equal(lohn({ ...sieg, siege: 5, coach: true }).summe, 15);
});

test('Die Zeilen ergeben zusammen die Summe', () => {
  for (const elo of [400, 600, 1000, 1400])
    for (const gewertet of [true, false])
      for (const siege of [0, 1, 9])
        for (const ausgang of ['s', 'r']) {
          const l = lohn({ ausgang, elo, gewertet, coach: false, siege });
          assert.equal(l.grund + l.wertung - l.abzug + l.erster, l.summe);
        }
});

test('Frühere Siege geben ein begrenztes Startguthaben', () => {
  assert.deepEqual([0, 7, 1000].map(startguthaben), [0, 35, 300]);
});

test('Jede Ware ist eindeutig, benannt und belegt dieselben Farben wie die anderen ihrer Art', () => {
  assert.equal(new Set(WAREN.map(schluessel)).size, WAREN.length);
  for (const w of WAREN) {
    assert.ok(w.de && w.en && w.preis >= 0, schluessel(w));
    const vorbild = findeWare(w.art, DABEI[w.art]);
    assert.deepEqual(Object.keys(w.farben ?? {}).sort(), Object.keys(vorbild.farben ?? {}).sort());
  }
});

test('Jedes Figurenset im Shop hat fünf verschiedene Formen, und jedes gezeichnete steht im Shop', () => {
  const ids = WAREN.filter((w) => w.art === 'figuren').map((w) => w.id);
  assert.deepEqual(ids, Object.keys(FIGUREN));
  for (const formen of Object.values(FIGUREN)) {
    assert.equal(new Set(formen).size, 5);
    for (const f of formen) assert.doesNotMatch(f, /NaN|undefined/);
  }
});

test('Ohne Kauf gelten genau die Farben aus dem Stylesheet', () => {
  const css = readFileSync(path.join(import.meta.dirname, '../src/styles/grundlage.css'), 'utf8');
  for (const [art, id] of Object.entries(DABEI))
    for (const [name, wert] of Object.entries(findeWare(art, id).farben ?? {}))
      assert.equal(css.match(new RegExp(`--${name}: ([^;]+);`))?.[1], wert, name);
});

// Kontrast nach WCAG
const hell = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const kontrast = (a, b) => {
  const [x, y] = [hell(a), hell(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('Text ist in jedem App-Design lesbar', () => {
  for (const { id, farben: f } of WAREN.filter((w) => w.art === 'app')) {
    const paare = ['ink', 'soft'].flatMap((t) =>
      ['bg', 'deep', 'karte', 'dialog'].map((g) => [t, g]),
    );
    paare.push(['auf', 'akz'], ['aufleise', 'akz'], ['akz', 'deep'], ['akz', 'karte']);
    paare.push(['hinweis', 'karte'], ['warnung', 'karte'], ['warnung', 'bg']);
    for (const [t, g] of paare)
      assert.ok(kontrast(f[t], f[g]) >= 4.5, `${id}: ${t} auf ${g} ${kontrast(f[t], f[g])}`);
  }
});

test('Markierungen heben sich auf jedem Brett ab', () => {
  for (const { id, farben: f } of WAREN.filter((w) => w.art === 'brett'))
    for (const feld of [f.a, f.b]) {
      assert.ok(kontrast(f.marke, feld) >= 2.3, `${id}: marke ${kontrast(f.marke, feld)}`);
    }
});
