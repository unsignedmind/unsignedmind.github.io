// Kleiner Server für die Entwicklung. ES-Module laden nicht über file://, und nichts darf zwischengespeichert werden.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 8080;
const TYPEN = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

createServer(async (anfrage, antwort) => {
  try {
    const { pathname } = new URL(anfrage.url, 'http://localhost');
    const datei = path.join(WURZEL, decodeURIComponent(pathname.replace(/\/$/, '/index.html')));
    if (!datei.startsWith(WURZEL + path.sep)) throw new Error('außerhalb des Projekts');
    const inhalt = await readFile(datei);
    antwort.writeHead(200, {
      'Content-Type': TYPEN[path.extname(datei)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    antwort.end(inhalt);
  } catch {
    antwort.writeHead(404).end('Nicht gefunden');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}/`));
