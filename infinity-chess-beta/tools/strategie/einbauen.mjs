// Schreibt die benoteten Aufgaben gepackt nach src/data/strategieaufgaben.js.
//   node tools/strategie/einbauen.mjs <datei.jsonl> ...
// Felder heißen dort a bis y, ein Zug sind zwei Buchstaben, ein schlechter Zug mit Antwort vier.
import { readFileSync, writeFileSync } from 'node:fs';

const ARTEN = [
  'setzen',
  'laufen',
  'umwandeln',
  'schau',
  'stark',
  'falle',
  'hinten',
  'stellen',
  'vorsprung',
  'remis',
];
const HOECHSTENS = 30;
const f = (s) => String.fromCharCode(97 + +s);
const kurz = (b) => b.replaceAll('/', '').replaceAll(/\.+/g, (x) => x.length);

const je = Object.fromEntries(ARTEN.map((art) => [art, new Map()]));
for (const datei of process.argv.slice(2))
  for (const zeile of readFileSync(datei, 'utf8').split('\n').filter(Boolean)) {
    const a = JSON.parse(zeile),
      b = kurz(a.b);
    if (je[a.art].size >= HOECHSTENS) continue;
    je[a.art].set(
      b,
      ['vorsprung', 'remis'].includes(a.art)
        ? [b, a.max, a.ruhe]
        : [
            b,
            a.gut.map((z) => [z].flat().map(f).join('')).join(' '),
            Object.entries(a.schlecht)
              .map(([z, antwort]) => [...z.split('-'), ...antwort].map(f).join(''))
              .join(' '),
            ...(a.art === 'laufen' ? [f(a.bauer) + f(a.bauer + 20)] : []),
          ],
    );
  }

const text = ARTEN.map(
  (art) =>
    `  ${art}: [\n${[...je[art].values()].map((x) => `    ${JSON.stringify(x).replaceAll('"', "'")},\n`).join('')}  ],\n`,
).join('');
writeFileSync(
  new URL('../../src/data/strategieaufgaben.js', import.meta.url),
  `// Erzeugt von tools/strategie/, hier nichts ändern. Je Aufgabe: Stellung, gute Züge, schlechte Züge mit der Antwort des
// Gegners. Felder heißen a bis y. Beim Aufstellen (setzen) nur das Zielfeld, bei vorsprung Figuren am Anfang und Halbzüge
// ohne Schlagen.
// prettier-ignore
export const STRATEGIEAUFGABEN = {
${text}};
`,
);
for (const art of ARTEN) console.log(art, je[art].size);
