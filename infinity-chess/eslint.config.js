import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['src/lib/embla-carousel.js'] }, // fremdes Paket, unverändert
  js.configs.recommended,
  {
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'prefer-const': ['error', { destructuring: 'all' }],
    },
  },
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  {
    // Die Spiellogik läuft auch im Worker und in den Tests: kein Zugriff auf die Seite
    files: ['src/engine/**/*.js'],
    ignores: ['src/engine/worker.js', 'src/engine/rechner.js'],
    languageOptions: {
      globals: { ...Object.fromEntries(Object.keys(globals.browser).map((k) => [k, 'off'])) },
    },
  },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  { files: ['tools/**', 'tests/**', '*.config.js'], languageOptions: { globals: globals.node } },
];
