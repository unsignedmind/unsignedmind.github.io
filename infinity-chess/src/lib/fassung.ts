// Was diese Fassung von den anderen Apps derselben Domain unterscheidet, aus fassung.config.js
export interface Fassung {
  name: string;
  standText: string;
  speicher: string;
  cache: string;
  alteCaches: string[];
}

declare const __FASSUNG__: Fassung | undefined; // setzt vite.config.js, in den Tests fehlt es

export const FASSUNG: Fassung =
  typeof __FASSUNG__ === 'undefined'
    ? { name: 'Infinity Chess', standText: 'Test', speicher: '', cache: 'test-', alteCaches: [] }
    : __FASSUNG__;

// Steht nur in der Seite, damit ein Release ohne Codeänderung die Skripte nicht ändert
export const version = (): string =>
  document.head.querySelector<HTMLMetaElement>('meta[name="version"]')?.content ?? '';
