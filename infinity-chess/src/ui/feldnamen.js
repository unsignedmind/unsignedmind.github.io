import * as engine from '../engine/index.js';
import { L } from '../i18n/sprache.js';

export const feldname = (n, s) => 'abcdefg'[s % n] + (n - ((s / n) | 0));

export function wegname(g, m) {
  if (m.from < 0) return '';
  const d = engine.weglauf(g, m),
    n = g.f.n;
  if (!d) return L(', durchs Portal', ', through the portal');
  const r = ((m.from / n) | 0) + d[0],
    c = (m.from % n) + d[1];
  return r < 0 || r >= n || c < 0 || c >= n ? L(', über den Rand', ', across the edge') : '';
}
