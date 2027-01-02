import * as engine from '../engine/index.js';
import type { Stellung, Zug } from '../state/typen.ts';
import { L } from './sprache.ts';

export const feldname = (n: number, s: number): string =>
  'abcdefg'[s % n] + (n - Math.trunc(s / n));

// „, über den Rand“ oder „, durchs Portal“, sonst leer
export function wegname(g: Pick<Stellung, 'f' | 'b'>, m: Zug): string {
  if (m.from < 0) return '';
  const d = engine.weglauf(g, m);
  const n = g.f.n;
  if (!d) return L(', durchs Portal', ', through the portal');
  const r = Math.trunc(m.from / n) + d[0];
  const c = (m.from % n) + d[1];
  return r < 0 || r >= n || c < 0 || c >= n ? L(', über den Rand', ', across the edge') : '';
}
