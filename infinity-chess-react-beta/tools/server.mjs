// Zeigt die gebaute App unter demselben Unterpfad wie GitHub Pages, samt den Nachbar-Apps derselben Domain.
// Nichts wird zwischengespeichert. Für die Entwicklung gibt es `npm run dev`.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { ORDNER, WURZEL } from '../fassung.config.js';

const DOMAIN = path.dirname(WURZEL);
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
    const datei = path.join(DOMAIN, decodeURIComponent(pathname.replace(/\/$/, '/index.html')));
    if (!datei.startsWith(DOMAIN + path.sep) || datei.includes(`${path.sep}.`))
      throw new Error('außerhalb des Projekts');
    const inhalt = await readFile(datei);
    antwort.writeHead(200, {
      'Content-Type': TYPEN[path.extname(datei)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    antwort.end(inhalt);
  } catch {
    antwort.writeHead(404).end('Nicht gefunden');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}/${ORDNER}/`));
