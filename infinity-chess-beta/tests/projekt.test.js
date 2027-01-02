// Prüft, was sonst erst im Browser auffiele: Aufbau der Module und Texte der Seite
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const WURZEL = path.resolve(import.meta.dirname, '..');
const lies = (datei) => readFileSync(path.join(WURZEL, datei), 'utf8');

// import … from, export … from, import '…' und import('…')
const IMPORTE = [
  /^(?:import|export)\b[^;]*?from '(\.[^']+)'/gm,
  /^import '(\.[^']+)'/gm,
  /\bimport\('(\.[^']+)'\)/g,
];
const module = new Map(
  readdirSync(path.join(WURZEL, 'src'), { recursive: true })
    .filter(
      (datei) =>
        /\.(js|tsx?)$/.test(datei) &&
        !datei.endsWith('.d.ts') &&
        !['sw.js', 'main.js'].includes(datei),
    )
    .map((datei) => {
      const name = path.posix.join('src', datei.split(path.sep).join('/'));
      const text = lies(name);
      const ziele = IMPORTE.flatMap((r) => [...text.matchAll(r)].map(([, z]) => z));
      return [name, ziele.map((z) => path.posix.join(path.posix.dirname(name), z))];
    }),
);

test('Jeder Import zeigt mit Endung auf eine vorhandene Datei', () => {
  for (const [name, importe] of module)
    for (const ziel of importe)
      assert.ok(
        /\.(js|tsx?|css)$/.test(ziel) && existsSync(path.join(WURZEL, ziel)),
        `${name} -> ${ziel}`,
      );
});

test('Es gibt keine Importzyklen', () => {
  const fertig = new Set();
  const besuche = (name, weg) => {
    assert.ok(!weg.includes(name), [...weg, name].join(' -> '));
    if (fertig.has(name)) return;
    for (const ziel of module.get(name) ?? []) besuche(ziel, [...weg, name]);
    fertig.add(name);
  };
  for (const name of module.keys()) besuche(name, []);
});

test('Importe zeigen nur zu tieferen Schichten', () => {
  const SCHICHTEN = [
    'styles',
    'lib',
    'engine',
    'data',
    'rechner',
    'state',
    'i18n',
    'stand',
    'online',
    'router.ts',
    'coach',
    'ui',
    'features',
    'routen.tsx',
    'App.tsx',
    'feldprobe.tsx',
    'main.tsx',
  ];
  const rang = (name) => {
    const r = SCHICHTEN.indexOf(name.split('/')[1]);
    assert.ok(r >= 0, `Keine Schicht: ${name}`);
    return r;
  };
  for (const [name, importe] of module)
    for (const ziel of importe) assert.ok(rang(ziel) <= rang(name), `${name} -> ${ziel}`);
});

test('Firebase lädt erst bei Bedarf', () => {
  // Nur online/firebase/ kennt die Pakete, und dorthin führt von außen nur import(…)
  const innen = (name) => name.startsWith('src/online/firebase/');
  for (const name of module.keys()) {
    if (innen(name)) continue;
    const text = lies(name);
    assert.doesNotMatch(text, /(from |import\()'@?firebase\//, name);
    assert.doesNotMatch(text, /^(import|export)\b[^;]*?'[^']*\/firebase\/[^']+'/m, name);
  }
});

test('Aktionen laufen ohne React und ohne JSX', () => {
  for (const [name, importe] of module) {
    if (!/^src\/(features|stand|online|coach|router)/.test(name) || !name.endsWith('.ts')) continue;
    if (/\/use[A-Z]/.test(name)) continue; // eigene Hooks
    assert.ok(!importe.some((z) => z.endsWith('.tsx')), name);
    assert.doesNotMatch(lies(name), /from 'react(-dom)?'/, name);
  }
});

test('Texte stehen nie fest, bevor die Sprache gewählt ist', () => {
  // L(…) direkt am Anfang einer Konstanten auf oberster Ebene liefe schon beim Laden
  for (const name of module.keys())
    assert.doesNotMatch(lies(name), /^(export )?const \w+(: [^=]+)? = L\(/m, name);
});
