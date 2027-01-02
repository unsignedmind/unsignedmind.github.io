import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { FASSUNGEN, fassungVon, WURZEL } from '../fassung.config.js';
import { baueManifest } from '../tools/manifest.mjs';
import { baueServiceWorker } from '../tools/release.mjs';

const lies = (datei) => readFileSync(path.join(WURZEL, datei), 'utf8');
const vorlage = lies('src/sw.js');

test('Jede Fassung hat eigene Vorsätze, keine räumt bei einer anderen auf', () => {
  const caches = {
    ...Object.fromEntries(Object.entries(FASSUNGEN).map(([o, f]) => [o, f.cache])),
    reactBeta: 'react-beta-ic-',
  };
  for (const [ordner, { cache, alteCaches }] of Object.entries(FASSUNGEN))
    for (const [anderer, name] of Object.entries(caches))
      if (anderer !== ordner)
        assert.ok(![cache, ...alteCaches].some((v) => name.startsWith(v)), `${ordner}: ${name}`);
  const speicher = [...Object.values(FASSUNGEN).map((f) => f.speicher), 'react-beta-'];
  assert.equal(new Set(speicher).size, speicher.length);
  // Diese Werte stehen in den Browsern der Spieler
  const { speicher: haupt, cache, alteCaches } = FASSUNGEN['infinity-chess'];
  assert.deepEqual([haupt, cache, alteCaches], ['', 'ic-', ['infinity-chess-']]);
  assert.throws(() => fassungVon('constructor'), /Unbekannter Ordner/);
});

test('Die Adressen der Symbole aus der Fassung ohne Framework antworten weiter', () => {
  for (const d of ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png'])
    assert.ok(
      readFileSync(path.join(WURZEL, d)).equals(
        readFileSync(path.join(WURZEL, 'src/statisch/app', d)),
      ),
      d,
    );
});

test('Der Cache wechselt mit jedem Inhalt, auch bei gleicher Version', () => {
  const baue = (inhalt) =>
    baueServiceWorker(vorlage, {
      ordner: 'infinity-chess-beta',
      version: 'heute',
      dateien: { './': inhalt, 'app/a.js': 'x' },
    });
  const name = (text) => text.match(/SPEICHER = "([^"]+)"/)[1];
  assert.match(name(baue('a')), /^beta-ic-heute-[0-9a-f]{8}$/);
  assert.notEqual(name(baue('a')), name(baue('b')));
  assert.equal(baue('a'), baue('a'));
});

test('Das Manifest verweist auf sich selbst, damit Android die installierte App erkennt', () => {
  for (const ordner of Object.keys(FASSUNGEN)) {
    const { id, related_applications: verwandte } = JSON.parse(baueManifest(ordner));
    assert.equal(id, `/${ordner}/`);
    assert.deepEqual(verwandte, [
      { platform: 'webapp', url: `https://unsignedmind.github.io${id}manifest.webmanifest` },
    ]);
  }
});

test('Die eingecheckte Ausgabe ist vollständig und für GitHub Pages geeignet', () => {
  assert.ok(existsSync(path.join(WURZEL, 'index.html')), 'npm run release fehlt');
  const umgebung = { self: { addEventListener() {} } };
  vm.runInNewContext(lies('sw.js') + ';self.liste = Object.keys(DATEIEN);', umgebung);
  const da = readdirSync(path.join(WURZEL, 'app'), { recursive: true }).map((d) => 'app/' + d);
  assert.deepEqual([...umgebung.self.liste].sort(), ['./', 'manifest.webmanifest', ...da].sort());
  assert.ok(!da.some((d) => path.basename(d).startsWith('_')));
  const seite = lies('index.html');
  assert.doesNotMatch(seite, /%[A-Z]+%/);
  for (const [, ziel] of seite.matchAll(/(?:href|src)="\.\/([^"]+)"/g))
    assert.ok(existsSync(path.join(WURZEL, ziel)), ziel);
});
