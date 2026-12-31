// Erzeugt ../infinity-chess-beta/, eine Beta neben der veröffentlichten App. Der Ordner wird dabei ganz ersetzt.
//   npm run beta                 aus den Dateien dieses Ordners
//   npm run beta -- <branch>     aus dem Stand eines Branches oder Commits
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORDNER = path.basename(WURZEL);
const PROJEKT = path.dirname(WURZEL);
const BETA = `${WURZEL}-beta`;

const HINWEIS = `# Infinity Chess Beta

Erzeugt mit \`npm run beta\` in \`${ORDNER}/\`. Hier nichts ändern, der nächste Lauf ersetzt den ganzen Ordner.
`;

// Entpackt den Stand aus Git nach ziel, ohne den Arbeitsordner anzufassen
function holeAusGit(stand, ziel) {
  const git = (...args) => execFileSync('git', args, { cwd: PROJEKT, maxBuffer: 2 ** 28 });
  const commit = git('rev-parse', '--verify', '--end-of-options', `${stand}^{commit}`);
  const archiv = git('archive', '--format=tar', `${commit.toString().trim()}:${ORDNER}`);
  mkdirSync(ziel, { recursive: true });
  execFileSync('tar', ['-xf', '-'], { cwd: ziel, input: archiv });
}

if (ORDNER.endsWith('-beta')) {
  console.error('Das hier ist schon die Beta. Bitte in infinity-chess/ ausführen.');
  process.exit(1);
}

const stand = process.argv[2];
const ablage = mkdtempSync(path.join(tmpdir(), 'infinity-chess-'));
try {
  // Erst vollständig vorbereiten, dann ersetzen: Scheitert etwas, bleibt die alte Beta stehen
  const neu = path.join(ablage, path.basename(BETA));
  if (stand) holeAusGit(stand, neu);
  else
    cpSync(WURZEL, neu, {
      recursive: true,
      filter: (datei) => path.basename(datei) !== 'node_modules',
    });
  writeFileSync(path.join(neu, 'README.md'), HINWEIS);
  // Setzt Name, Kennung, Version und Prüfsummen passend zum Ordner
  execFileSync(process.execPath, [path.join(neu, 'tools', 'release.mjs')], { stdio: 'inherit' });
  if (existsSync(BETA)) rmSync(BETA, { recursive: true });
  cpSync(neu, BETA, { recursive: true });
} finally {
  rmSync(ablage, { recursive: true, force: true });
}
console.log(`Beta aus ${stand ?? 'den aktuellen Dateien'} liegt in ${path.basename(BETA)}/.`);
