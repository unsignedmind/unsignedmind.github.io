import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fassungVon, ORDNER } from './fassung.config.js';
import { baueManifest } from './tools/manifest.mjs';

const fassung = fassungVon(ORDNER);

// tools/release.mjs gibt die Version vor. Sie steht nur in der Seite, damit ein Release ohne Codeänderung die Namen der
// Skripte nicht ändert.
const version = process.env.VERSION ?? 'Entwicklung';

export default defineConfig(({ command }) => ({
  root: 'src',
  base: './',
  publicDir: 'statisch',
  define: {
    __FASSUNG__: JSON.stringify(fassung),
    // state/lager.ts friert nur beim Entwickeln und in den Tests ein
    __FRIERT_EIN__: JSON.stringify(command === 'serve'),
  },
  plugins: [
    react(),
    {
      name: 'fassung',
      transformIndexHtml: (seite) =>
        seite
          .replaceAll('%NAME%', fassung.name)
          .replaceAll('%ORDNER%', ORDNER)
          .replaceAll('%VERSION%', version),
      // Im Release schreibt es tools/release.mjs
      configureServer: (server) => {
        server.middlewares.use('/manifest.webmanifest', (_, antwort) => {
          antwort.setHeader('Content-Type', 'application/manifest+json');
          antwort.end(baueManifest(ORDNER));
        });
      },
    },
  ],
  build: {
    outDir: '../.bau',
    emptyOutDir: true,
    assetsDir: 'app',
    assetsInlineLimit: 0, // jede Datei steht mit Prüfsumme in der Liste des Service Workers
    cssMinify: false,
    modulePreload: { polyfill: false },
    // Kein Name beginnt mit einem Unterstrich: Jekyll auf GitHub Pages liefert solche Dateien nicht aus
    rolldownOptions: {
      output: {
        entryFileNames: 'app/start-[hash].js',
        chunkFileNames: 'app/teil-[hash].js',
        assetFileNames: 'app/datei-[name]-[hash][extname]',
      },
    },
  },
  worker: {
    format: 'es',
    rolldownOptions: { output: { entryFileNames: 'app/worker-[hash].js' } },
  },
}));
