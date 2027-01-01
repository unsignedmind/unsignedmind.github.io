// Öffnet den Rückblick: bewertet jede Stellung nach dem Aufstellen und sucht den Zug, an dem die Partie kippt
import { chance } from '../../coach/chance.ts';
import * as engine from '../../engine/index.js';
import { baueLauf } from '../../lib/lauf.ts';
import { rechne } from '../../rechner/rechner.ts';
import { geheZu, geheZurueck } from '../../router.ts';
import { partieLager } from '../../state/partie.ts';
import { rueckblickLager, setzeRueckblick } from '../../state/rueckblick.ts';
import type { Analysepunkt, Rueckblick, Spielverlauf } from '../../state/typen.ts';
import { brichSprungAb, springe } from './blaettern.ts';

const lauf = baueLauf();

type Stellungen = Rueckblick['pos'];

function stellungenVon(q: Spielverlauf): Stellungen {
  const alle = [...q.hist.map(({ g }, h) => ({ g, h })), { g: q.g, h: q.hist.length }];
  const pos = alle.filter((p) => !engine.setzen(p.g));
  return pos.map((p, i) => ({
    ...p,
    m: i < pos.length - 1 ? (q.hist[p.h + 1] ?? q).letzt : null,
  }));
}

// Chance für Hell je Stellung und der Wendepunkt. Wie gut ein Zug war, misst der Abstand zum stärksten in derselben Suche.
export function werteAus(
  q: Pick<Spielverlauf, 'o'>,
  pos: Stellungen,
  roh: readonly Analysepunkt[],
  sieger: -1 | 0 | 1,
): Pick<Rueckblick, 'ana' | 'hell' | 'wende' | 'start'> {
  const hell = [
    ...roh.map(({ w }, i) => chance(pos[i].g.turn ? -w : w)),
    sieger < 0 ? 0.5 : sieger ? 0 : 1,
  ];
  const ana = roh.map((a, i) => {
    const m = pos[i].m;
    const gleich = !!m && m.from === a.best.from && m.to === a.best.to;
    const minus = !m || gleich || a.ges === null ? 0 : Math.max(0, chance(a.w) - chance(a.ges));
    return { ...a, gleich, minus };
  });
  let wende = -1;
  let max = 0.12;
  ana.forEach((a, i) => {
    if ((sieger < 0 || pos[i].g.turn !== sieger) && a.minus > max) {
      max = a.minus;
      wende = i;
    }
  });
  const vorn = sieger < 0 ? 0.5 : sieger ? 1 - hell[0] : hell[0];
  const start = vorn > 0.85 && max < 0.35 && q.o.art !== 'zufall';
  return { ana, hell, start, wende: start ? -1 : wende };
}

// Ohne q die laufende Partie. archiv: Kennung im Archiv, sonst 0
export async function rueckblick(
  q: Spielverlauf = partieLager.lies().partie,
  archiv = 0,
): Promise<void> {
  const e = engine.ende(q.g);
  if (!e) return;
  const pos = stellungenVon(q);
  if (pos.length < 2) return; // beim Aufstellen beendet, es gibt nichts zu zeigen
  const gilt = lauf.beginne();
  brichSprungAb();
  rueckblickLager.setze({
    r: {
      q,
      archiv,
      pos,
      ana: [],
      i: pos.length - 1,
      alt: null,
      vorher: false,
      wende: -1,
      fertig: false,
      start: false,
      sieger: e.sieger,
      hell: [],
    },
    bewegung: null,
  });
  geheZu('rueckblick');
  const ana: Analysepunkt[] = [];
  for (const { g, m } of pos.slice(0, -1)) {
    let x: engine.Analyse;
    try {
      x = await rechne('beste', g, 3, m ?? { from: -2, to: -2 }, 420);
    } catch {
      if (gilt()) geheZurueck();
      return;
    }
    if (!gilt()) return;
    ana.push({ best: x.liste[0], w: x.liste[0].w, liste: x.liste, ges: x.ges });
    setzeRueckblick({ ana: [...ana] });
  }
  const ergebnis = werteAus(q, pos, ana, e.sieger);
  setzeRueckblick({ ...ergebnis, fertig: true });
  void springe(Math.max(0, ergebnis.wende));
}

export function verlasseRueckblick(): void {
  lauf.brichAb();
  brichSprungAb();
  rueckblickLager.setze({ r: null, bewegung: null });
}
