// Prüft, was sonst erst im Browser auffiele: Aufbau der Module und Texte der Seite
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ENGLISCH } from '../src/i18n/englisch.js';

const WURZEL = path.resolve(import.meta.dirname, '..');
const lies = (datei) => readFileSync(path.join(WURZEL, datei), 'utf8');

const module = new Map(
  readdirSync(path.join(WURZEL, 'src'), { recursive: true })
    .filter((datei) => datei.endsWith('.js'))
    .map((datei) => {
      const name = path.posix.join('src', datei.split(path.sep).join('/'));
      const importe = [...lies(name).matchAll(/^(?:import|export)\b[^;]*?from '(\.[^']+)'/gm)];
      return [name, importe.map(([, z]) => path.posix.join(path.posix.dirname(name), z))];
    }),
);

test('Jeder Import zeigt auf eine vorhandene Datei', () => {
  for (const [name, importe] of module)
    for (const ziel of importe) assert.ok(module.has(ziel), `${name} -> ${ziel}`);
});

test('Es gibt keine Importzyklen', () => {
  const fertig = new Set();
  const besuche = (name, weg) => {
    assert.ok(!weg.includes(name), [...weg, name].join(' -> '));
    if (fertig.has(name)) return;
    for (const ziel of module.get(name)) besuche(ziel, [...weg, name]);
    fertig.add(name);
  };
  for (const name of module.keys()) besuche(name, []);
});

test('Importe zeigen nur zu tieferen Schichten', () => {
  const SCHICHTEN = [
    'lib',
    'engine',
    'data',
    'state',
    'i18n',
    'ui',
    'router.js',
    'features',
    'main.js',
  ];
  const rang = (name) => SCHICHTEN.indexOf(name.split('/')[1]);
  for (const [name, importe] of module)
    for (const ziel of importe) assert.ok(rang(ziel) <= rang(name), `${name} -> ${ziel}`);
});

test('Jede Übersetzung gehört zu einem Text der Seite', () => {
  const seite = lies('index.html').replace(/\s+/g, ' ');
  for (const text of Object.keys(ENGLISCH))
    assert.ok(
      new RegExp(
        `(>|") ?${RegExp.escape?.(text) ?? text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} ?(<|")`,
      ).test(seite),
      text,
    );
});

test('Das Manifest verweist auf sich selbst, damit Android die installierte App erkennt', () => {
  const { id, related_applications: verwandte } = JSON.parse(lies('manifest.webmanifest'));
  assert.deepEqual(verwandte, [
    { platform: 'webapp', url: `https://unsignedmind.github.io${id}manifest.webmanifest` },
  ]);
});
