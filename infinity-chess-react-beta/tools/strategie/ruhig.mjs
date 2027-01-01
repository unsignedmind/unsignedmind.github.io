// Wie oft ist ein ruhiger Zug der beste, obwohl man schlagen könnte? Stellungen aus Partien, Hell am Zug
import * as E from '../../src/engine/index.js';
import { zufallsstart } from '../../src/features/partie/zufallsstart.js';
const bis = Date.now() + 55000;
let n = 0,
  r = 0,
  gl = 0;
while (Date.now() < bis) {
  const g = zufallsstart(5, (Math.random() * 2) | 0);
  for (let k = (Math.random() * 16) | 0; k > 0 && !E.ende(g); k--) E.mach(g, E.bot(g, 3, 200));
  if (E.ende(g)) continue;
  const z = E.zuege(g);
  if (!z.some((m) => m.from >= 0 && g.b[m.to])) continue;
  const l = E.beste(g, 99, null, 400).liste,
    ru = l.find((m) => !g.b[m.to]),
    s = l.find((m) => g.b[m.to]);
  n++;
  if (!ru) continue;
  if (ru.w - s.w > 30) r++;
  else if (Math.abs(ru.w - s.w) <= 30) gl++;
}
console.log(n, r, gl);
