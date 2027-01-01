import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

const verboten = (...regeln) => ({
  'no-restricted-syntax': [
    'error',
    ...regeln.map(([selector, message]) => ({ selector, message })),
  ],
});
const VERAENDERT = [
  'CallExpression[callee.object.name="engine"][callee.property.name=/^(mach|gibAuf|einigeRemis)$/]',
  'Verändert die Stellung an Ort und Stelle: nachZug, aufgegeben oder remisVereinbart aus state/stellung.ts nehmen.',
];
const HTML = [
  'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
  'Nur ui/Svg.tsx setzt HTML, und nur aus Konstanten.',
];
const INNER = [
  'MemberExpression[property.name=/^(innerHTML|outerHTML|insertAdjacentHTML)$/]',
  'React zeichnet die Seite.',
];
const SUCHE = [
  'CallExpression[callee.property.name=/^(getElementById|querySelector|querySelectorAll)$/]',
  'Auf Elemente nur über eine eigene ref zugreifen.',
];

export default ts.config(
  { ignores: ['app/', 'sw.js', '.bau/'] },
  js.configs.recommended,
  {
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'prefer-const': ['error', { destructuring: 'all' }],
    },
  },
  { files: ['**/*.{ts,tsx}'], extends: [ts.configs.recommended] },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { disallowTypeAnnotations: false }],
    },
  },
  { files: ['src/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended },
  {
    files: ['src/**/*.{js,ts,tsx}'],
    languageOptions: { globals: globals.browser },
    rules: verboten(VERAENDERT, HTML, INNER, SUCHE),
  },
  {
    // ui/ darf in Elementen suchen, an denen es selbst eine ref hält
    files: ['src/ui/**', 'src/lib/fassung.ts', 'src/main.tsx'],
    rules: verboten(VERAENDERT, HTML, INNER),
  },
  { files: ['src/ui/Svg.tsx'], rules: verboten(VERAENDERT, INNER, SUCHE) },
  {
    // Spielen auf einer eigenen Kopie
    files: [
      'src/state/stellung.ts',
      'src/stand/archiv.ts',
      'src/ui/zugklang.js',
      'src/features/lernen/**',
    ],
    rules: verboten(HTML, INNER),
  },
  {
    // Die Spiellogik läuft auch im Worker und in den Tests: kein Zugriff auf die Seite
    files: ['src/engine/**/*.js'],
    languageOptions: {
      globals: { ...Object.fromEntries(Object.keys(globals.browser).map((k) => [k, 'off'])) },
    },
  },
  {
    files: ['src/sw.js'],
    languageOptions: { sourceType: 'script', globals: globals.serviceworker },
  },
  { files: ['tools/**', 'tests/**', '*.config.js'], languageOptions: { globals: globals.node } },
);
