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
  // Was die heutigen Apps derselben Domain löschen
  const haupt = (name) => name.startsWith('ic-') || name.startsWith('infinity-chess-');
  const beta = (name) => name.startsWith('beta-ic-');
  const { cache, speicher, alteCaches } = FASSUNGEN['infinity-chess-react-beta'];
  assert.ok(!haupt(cache) && !beta(cache));
  for (const fremd of ['ic-1', 'infinity-chess-1', 'beta-ic-1'])
    assert.ok(![cache, ...alteCaches].some((v) => fremd.startsWith(v)), fremd);
  assert.ok(speicher && !'beta-infinity-elo'.startsWith(speicher));
  assert.throws(() => fassungVon('constructor'), /Unbekannter Ordner/);
});

test('Der Cache wechselt mit jedem Inhalt, auch bei gleicher Version', () => {
  const baue = (inhalt) =>
    baueServiceWorker(vorlage, {
      ordner: 'infinity-chess-react-beta',
      version: 'heute',
      dateien: { './': inhalt, 'app/a.js': 'x' },
    });
  const name = (text) => text.match(/SPEICHER = "([^"]+)"/)[1];
  assert.match(name(baue('a')), /^react-beta-ic-heute-[0-9a-f]{8}$/);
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
