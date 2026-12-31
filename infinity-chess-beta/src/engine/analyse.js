import { aktiviereFeld } from './brett.js';
import { WIN } from './konstanten.js';
import { erzeugeZuege, kopie } from './regeln.js';
import { bisFristende, setzeFrist, sortiere } from './suche.js';
import { bereiteVor, bewerteTief } from './tiefensuche.js';

// Für die Analyse: die k stärksten Züge und der gespielte, alle in derselben Suchtiefe genau bewertet.
// Nur für fertig aufgestellte Bretter.
export function beste(g0, k, m0, ms) {
  aktiviereFeld(g0.f);
  const g = kopie(g0),
    ist = (m) => !!m0 && m.from === m0.from && m.to === m0.to;
  let zs = sortiere(g, erzeugeZuege(g)),
    erg = null;
  bereiteVor(g);
  setzeFrist(Infinity); // die erste Tiefe wird immer fertig
  bisFristende(() => {
    for (let d = 0; d < 30; d++) {
      const l = [];
      let ges = null;
      for (const m of zs) {
        const al = l.length < k ? -Infinity : l[k - 1].w,
          v = bewerteTief(g, m, d, ist(m) ? -Infinity : al);
        if (ist(m)) ges = v;
        if (v > al) {
          l.push({ from: m.from, to: m.to, t: m.t, w: v });
          l.sort((a, b) => b.w - a.w);
          l.length = Math.min(l.length, k);
        }
      }
      erg = { liste: l, ges, d };
      const v = new Map(l.map((m) => [m.from + '-' + m.to, m.w]));
      zs = zs
        .slice()
        .sort(
          (a, b) =>
            (v.get(b.from + '-' + b.to) ?? -Infinity) - (v.get(a.from + '-' + a.to) ?? -Infinity) ||
            0,
        );
      if ((l[0].w > WIN - 100 && l.every((m) => m.w > WIN - 100)) || l[0].w < -WIN + 100) break;
      if (!d) setzeFrist(ms);
    }
  });
  return erg;
}
