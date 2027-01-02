// Fügt Partien vom Gerät und seitenweise Geladenes zu einer Liste zusammen, neueste zuerst. Reine Funktionen.
import type { Fehlerart } from '../../online/fehler.ts';
import type { Eintrag } from './eintrag.ts';

export type Filter = 'alle' | 'online' | 'bots';

// Was von einer Seite im Konto schon da ist
export interface Quelle {
  readonly partien: readonly Eintrag[];
  readonly geladen: boolean; // mindestens die erste Seite
  readonly mehr: boolean;
  readonly laedt: boolean;
  readonly fehler: Fehlerart | null;
}
export const UNGELADEN: Quelle = {
  partien: [],
  geladen: false,
  mehr: true,
  laedt: false,
  fehler: null,
};
// Ohne Konto liegt alles auf dem Gerät
export const VOLLSTAENDIG: Quelle = { ...UNGELADEN, geladen: true, mehr: false };

export type Quellen = Readonly<Record<'online' | 'bots', Quelle>>;
export type Quellname = keyof Quellen;

const quellenFuer = (filter: Filter): readonly Quellname[] =>
  filter === 'alle' ? ['online', 'bots'] : [filter];

// Ältere als diese zeigt die Liste noch nicht, sonst fehlten dazwischen welche. Ohne Netz ist eine Lücke besser als nichts.
const grenze = (q: Quelle): number =>
  q.geladen && q.mehr && !q.fehler ? (q.partien.at(-1)?.am ?? Infinity) : -Infinity;

// Auf dem Gerät steht der neuere Ausgang, etwa nach „Rückgängig“. Nur online weiß der Server mehr.
function vereinige(geladen: readonly Eintrag[], lokal: readonly Eintrag[]): Map<string, Eintrag> {
  const alle = new Map(geladen.map((e) => [e.key, e]));
  for (const l of lokal) {
    const e = alle.get(l.key);
    alle.set(
      l.key,
      e && l.von === 'online'
        ? { ...e, partie: l.partie, b: e.b ?? l.b, gegnerElo: e.gegnerElo ?? l.gegnerElo }
        : l,
    );
  }
  return alle;
}

export interface Ansicht {
  readonly partien: readonly Eintrag[];
  readonly mehr: boolean; // es gibt weitere, die noch nicht geladen sind
  readonly laedt: boolean;
  readonly fehler: Fehlerart | null;
}

// Bei „Bots“ fehlen Partien zu zweit, sie stehen nur unter „Alle“
export function ansicht(quellen: Quellen, lokal: readonly Eintrag[], filter: Filter): Ansicht {
  const gefragt = quellenFuer(filter).map((k) => quellen[k]);
  const ab = Math.max(...gefragt.map(grenze));
  const alle = vereinige(
    gefragt.flatMap((q) => q.partien),
    lokal,
  );
  return {
    partien: [...alle.values()]
      .filter((e) => e.am >= ab && (filter === 'alle' || e.von === filter))
      .sort((a, b) => b.am - a.am),
    mehr: gefragt.some((q) => q.mehr && !q.fehler),
    laedt: gefragt.some((q) => q.laedt),
    fehler: gefragt.find((q) => q.fehler)?.fehler ?? null,
  };
}

// Was als Nächstes geladen werden muss, damit die Liste länger wird
export function naechste(quellen: Quellen, filter: Filter): readonly Quellname[] {
  const offen = quellenFuer(filter).filter((k) => quellen[k].mehr && !quellen[k].fehler);
  const ungeladen = offen.filter((k) => !quellen[k].geladen);
  if (ungeladen.length) return ungeladen;
  const ab = Math.max(...offen.map((k) => grenze(quellen[k])));
  return offen.filter((k) => grenze(quellen[k]) === ab);
}

// Die neu geladene erste Seite vor das schon Bekannte. Passt beides nicht aneinander, beginnt die Liste neu.
export function mitErsterSeite(
  q: Quelle,
  partien: readonly Eintrag[],
  mehr: boolean,
): Pick<Quelle, 'partien' | 'mehr'> {
  const neu = new Set(partien.map((e) => e.key));
  if (!mehr || !q.partien.some((e) => neu.has(e.key))) return { partien, mehr };
  const ab = partien.at(-1)?.am ?? 0;
  return {
    partien: [...partien, ...q.partien.filter((e) => !neu.has(e.key) && e.am <= ab)],
    mehr: q.mehr,
  };
}
