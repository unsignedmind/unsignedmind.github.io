// Startet die Emulatoren für Datenbank und Anmeldung auf freien Ports, damit mehrere Läufe sich nicht stören.
// Braucht Java, siehe README.
//   npm run test:emulator            alle Tests in tests/emulator/
//   npm run test:emulator -- regeln  nur Dateien, die so beginnen
//   npm run dev:online               Entwicklungsserver gegen leere Emulatoren
import { spawn } from 'node:child_process';
import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import { WURZEL } from '../fassung.config.js';

const PROJEKT = 'demo-infinity-chess'; // „demo-“ verhindert jeden Zugriff auf echte Dienste
const programm = (name) => path.join(WURZEL, 'node_modules/.bin', name);

// Alle zugleich belegen, damit kein Port zweimal vorkommt
async function freiePorts(anzahl) {
  const server = await Promise.all(
    Array.from(
      { length: anzahl },
      () =>
        new Promise((ok, fehler) => {
          const s = createServer().once('error', fehler);
          s.listen(0, '127.0.0.1', () => ok(s));
        }),
    ),
  );
  const ports = server.map((s) => s.address().port);
  await Promise.all(server.map((s) => new Promise((ok) => s.close(ok))));
  return ports;
}

const [was, muster = ''] = process.argv.slice(2);
const dateien = readdirSync(path.join(WURZEL, 'tests/emulator'))
  .filter((d) => d.endsWith('.emulator.ts') && d.startsWith(muster))
  .map((d) => `tests/emulator/${d}`);
if (was !== 'dev' && (was !== 'test' || !dateien.length)) {
  console.error('Aufruf: node tools/emulator.mjs dev | test [Anfang des Dateinamens]');
  process.exit(1);
}

const [datenbank, anmeldung, hub, logging] = await freiePorts(4);
const auf = (port) => ({ host: '127.0.0.1', port });
const konfig = `.emulator-${process.pid}.json`;
writeFileSync(
  path.join(WURZEL, konfig),
  JSON.stringify({
    database: { rules: 'database.rules.json' },
    emulators: {
      database: auf(datenbank),
      auth: auf(anmeldung),
      hub: auf(hub),
      logging: auf(logging),
      ui: { enabled: false },
    },
  }),
);

// Nacheinander, denn alle teilen sich eine Datenbank
const befehl =
  was === 'dev'
    ? `"${programm('vite')}"`
    : `"${process.execPath}" --test --test-concurrency=1 ${dateien.join(' ')}`;
const lauf = spawn(
  programm('firebase'),
  ['emulators:exec', '--config', konfig, '--project', PROJEKT, '--only', 'database,auth', befehl],
  {
    cwd: WURZEL,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_EMULATOR_DATENBANK: `127.0.0.1:${datenbank}`,
      VITE_EMULATOR_ANMELDUNG: `127.0.0.1:${anmeldung}`,
    },
  },
);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => lauf.kill(signal));
lauf.on('exit', (code) => {
  rmSync(path.join(WURZEL, konfig), { force: true });
  process.exit(code ?? 1);
});
