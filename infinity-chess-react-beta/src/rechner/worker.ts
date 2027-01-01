import * as engine from '../engine/index.js';

type Funktion = (...args: unknown[]) => unknown;

addEventListener('message', ({ data: { nr, fn, args } }: MessageEvent) => {
  try {
    postMessage({ nr, r: (engine as unknown as Record<string, Funktion>)[fn](...args) });
  } catch (e) {
    postMessage({ nr, fehler: String(e) });
  }
});
