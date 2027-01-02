import * as engine from '../engine/index.js';
import { baueSpeicherstand, istObjekt, istZahl, SCHLUESSEL } from '../state/speicher.ts';
import type {
  Einstellung,
  LetzterZug,
  Partie,
  Seite,
  Spielverlauf,
  Stellung,
  Verlaufseintrag,
} from '../state/typen.ts';
import { istEinstellung, istGrundstellung } from './pruefen.ts';

// Jede beendete Partie, gespeichert als Stellung nach dem Aufstellen plus Züge
export interface Archivpartie {
  readonly id: number; // Zeitpunkt
  readonly o: Einstellung;
  readonly g: Pick<Stellung, 'f' | 'b' | 'turn' | 'start' | 'max'>;
  readonly z: readonly (readonly [von: number, nach: number] | 0)[]; // 0 ausgesetzt
  readonly s: -1 | 0 | 1; // Sieger
  readonly auf?: Seite | -1; // fehlt, wenn die Partie zu Ende gespielt ist
  readonly v?: boolean; // aus dem Rückblick weitergespielt
  readonly zurueck?: boolean; // mit „Rückgängig“ gespielt, fehlt bei älteren Partien
}

const HOECHSTENS = 60;

function istArchivpartie(x: unknown): x is Archivpartie {
  if (!istObjekt(x) || !istZahl(x.id) || !istEinstellung(x.o) || !istGrundstellung(x.g))
    return false;
  const felder = x.g.b.length;
  const istFeld = (s: unknown) =>
    Number.isInteger(s) && (s as number) >= 0 && (s as number) < felder;
  return (
    [-1, 0, 1].includes(x.s as number) &&
    Array.isArray(x.z) &&
    x.z.every((m) => m === 0 || (Array.isArray(m) && m.length === 2 && m.every(istFeld)))
  );
}

export const archiv = baueSpeicherstand<readonly Archivpartie[]>({
  schluessel: SCHLUESSEL.partien,
  ersatz: () => [],
  pruefe: (x) => (Array.isArray(x) ? x.filter(istArchivpartie) : null),
});

// Legt die Partie ab, wenn sie zu Ende ist, und liefert sie mit ihrer Kennung
export function archiviere(partie: Partie): Partie {
  const { g, hist, o } = partie;
  const e = engine.ende(g);
  if (!e || !partie.da) return partie;
  const i0 = hist.findIndex((h) => !engine.setzen(h.g));
  if (i0 < 0) return partie;
  const id = partie.pid || Date.now(); // nach „Rückgängig“ ersetzt der neue Ausgang den alten
  const { f, b, turn, start, max } = hist[i0].g;
  const neu: Archivpartie = {
    id,
    o,
    g: { f, b, turn, start, max },
    z: [...hist.slice(i0 + 1), partie].map(({ letzt }) => (letzt ? [letzt.from, letzt.to] : 0)),
    s: e.sieger,
    ...(g.auf === undefined ? {} : { auf: g.auf }),
    v: !!partie.variante,
    zurueck: !!partie.zurueck,
  };
  archiv.aendere((alle) => [neu, ...alle.filter((p) => p.id !== id)].slice(0, HOECHSTENS));
  return { ...partie, pid: id };
}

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
