import * as engine from '../engine/index.js';
import { baueSpeicherstand, raumJetzt, SCHLUESSEL } from '../state/speicher.ts';
import type { LetzterZug, Partie, Spielverlauf, Stellung, Verlaufseintrag } from '../state/typen.ts';
import { istArchivpartie, type Archivpartie } from './archivpartie.ts';
import { merkePartie } from './buchungen.ts';

export type { Archivpartie } from './archivpartie.ts';

export const HOECHSTENS = 60;

// Auf dem Gerät. Im Raum eines Kontos sind es die neuesten von allen Geräten, der Rest liegt in der Datenbank.
export const archiv = baueSpeicherstand<readonly Archivpartie[]>({
  schluessel: SCHLUESSEL.partien,
  ersatz: () => [],
  pruefe: (x) => (Array.isArray(x) ? x.filter(istArchivpartie) : null),
  jeKonto: true,
});

// In der Form des Archivs, null wenn sie nicht zu Ende ist oder nie gezogen wurde
export function alsArchivpartie(partie: Partie, id: number): Archivpartie | null {
  const { g, hist, o } = partie;
  const e = engine.ende(g);
  const i0 = hist.findIndex((h) => !engine.setzen(h.g));
  if (!e || i0 < 0) return null;
  const { f, b, turn, start, max } = hist[i0].g;
  return {
    id,
    o,
    g: { f, b, turn, start, max },
    z: [...hist.slice(i0 + 1), partie].map(({ letzt }) => (letzt ? [letzt.from, letzt.to] : 0)),
    s: e.sieger,
    ...(g.auf === undefined ? {} : { auf: g.auf }),
    ...(partie.wertung && { wertung: partie.wertung }),
    v: !!partie.variante,
    zurueck: !!partie.zurueck,
  };
}

// Legt die Partie ab, wenn sie zu Ende ist, und liefert sie mit ihrer Kennung
export function archiviere(partie: Partie): Partie {
  if (!partie.da) return partie;
  const id = partie.pid || Date.now(); // nach „Rückgängig“ ersetzt der neue Ausgang den alten
  const neu = alsArchivpartie(partie, id);
  if (!neu) return partie;
  // Online-Partien liegen schon in der Datenbank
  if (raumJetzt() !== null && partie.o.sp !== 3) merkePartie(neu);
  archiv.aendere((alle) => [neu, ...alle.filter((p) => p.id !== id)].slice(0, HOECHSTENS));
  return { ...partie, pid: id };
}

// Neueste zuerst. Bei gleicher Kennung gilt die spätere Liste.
export const vereinigeArchiv = (
  ...listen: readonly (readonly Archivpartie[])[]
): readonly Archivpartie[] =>
  [...new Map(listen.flat().map((p) => [p.id, p])).values()].sort((a, b) => b.id - a.id);

// Spielt eine gespeicherte Partie nach
export function spieleNach(p: Archivpartie): Spielverlauf {
  const g: Stellung = {
    ...p.g,
    b: [...p.g.b],
    hand: engine.leereHaende(),
    quiet: 0,
    blind: false,
  };
  const hist: Verlaufseintrag[] = [];
  const weg: [number[], number[]] = [[], []];
  const kopieWeg = () => [[...weg[0]], [...weg[1]]] as const;
  let letzt: LetzterZug | null = null;
  for (const z of p.z) {
    hist.push({ g: engine.kopie(g), letzt, weg: kopieWeg() });
    const m = z ? { from: z[0], to: z[1], t: Math.abs(g.b[z[0]]) } : { from: -2, to: -2, t: 0 };
    const alt = z ? g.b[z[1]] : 0;
    if (alt) weg[alt < 0 ? 1 : 0].push(Math.abs(alt));
    engine.mach(g, m);
    letzt = z ? m : null;
  }
  if (p.auf === -1) engine.einigeRemis(g);
  else if (p.auf !== undefined) engine.gibAuf(g, p.auf);
  return { g, o: p.o, hist, letzt, weg, variante: p.v, zurueck: p.zurueck };
}
