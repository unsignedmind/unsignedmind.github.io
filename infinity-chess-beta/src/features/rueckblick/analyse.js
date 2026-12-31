import * as engine from '../../engine/index.js';
import { rechne } from '../../engine/rechner.js';
import { state } from '../../state/zustand.js';
import { zeichne } from '../../ui/ansicht.js';
import { geheZu } from '../../router.js';
import { springe } from './blaettern.js';
import { chance } from './chance.js';

// Bewertet jede Stellung nach dem Aufstellen und sucht den Zug, an dem die Partie kippt.
// q: die laufende Partie oder eine aus dem Archiv, archiv: deren Kennung
export async function rueckblick(q = state.partie, archiv = 0) {
  if (!engine.ende(q.g)) return;
  const alle = [...q.hist.map((h, i) => ({ g: h.g, h: i })), { g: q.g, h: q.hist.length }],
    letzte = (i) => (i < q.hist.length ? q.hist[i].letzt : q.letzt);
  const pos = alle.filter((p) => !engine.setzen(p.g));
  pos.forEach((p, i) => {
    p.m = i < pos.length - 1 ? letzte(p.h + 1) : null;
  });
  const e = engine.ende(q.g),
    ich = (state.rueckblick = {
      q,
      archiv,
      pos,
      ana: [],
      i: pos.length - 1,
      wende: -1,
      fertig: false,
      sieger: e.sieger,
    });
  geheZu('rueckblick');
  for (let i = 0; i < pos.length - 1; i++) {
    const x = await rechne('beste', pos[i].g, 3, pos[i].m || { from: -2, to: -2 }, 420);
    if (state.rueckblick !== ich) return;
    ich.ana[i] = { best: x.liste[0], w: x.liste[0].w, liste: x.liste, ges: x.ges };
    zeichne();
  }
  // Chance für Hell je Stellung. Wie gut ein Zug war, misst der Abstand zum stärksten Zug in derselben Suche
  ich.hell = [];
  ich.hell[pos.length - 1] = e.sieger < 0 ? 0.5 : e.sieger ? 0 : 1;
  for (let i = pos.length - 2; i >= 0; i--) {
    const w = ich.ana[i].w;
    ich.hell[i] = chance(pos[i].g.turn ? -w : w);
  }
  ich.ana.forEach((a, i) => {
    const m = pos[i].m;
    a.gleich = !!m && m.from === a.best.from && m.to === a.best.to;
    a.minus = !m || a.gleich || a.ges === null ? 0 : Math.max(0, chance(a.w) - chance(a.ges));
  });
  let max = 0.12;
  ich.ana.forEach((a, i) => {
    if ((e.sieger < 0 || pos[i].g.turn !== e.sieger) && a.minus > max) {
      max = a.minus;
      ich.wende = i;
    }
  });
  const vorn = e.sieger < 0 ? 0.5 : e.sieger ? 1 - ich.hell[0] : ich.hell[0];
  ich.start = vorn > 0.85 && max < 0.35 && q.o.art !== 'zufall';
  if (ich.start) ich.wende = -1;
  ich.fertig = true;
  springe(Math.max(0, ich.wende));
}
