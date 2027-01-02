// Eine beendete Partie in der Liste, egal ob sie vom Gerät, aus dem Konto oder aus dem Online-Verlauf kommt
import { liesFiguren } from '../../online/protokoll.ts';
import type { Archivpartie } from '../../stand/archiv.ts';
import type { Groesse, Modus, Seite, Wertung } from '../../state/typen.ts';
import type { Vergangene } from '../onlinepartie/ablauf.ts';

export type Herkunft = 'online' | 'bots' | 'zwei'; // zwei: zu zweit an einem Gerät

export interface Eintrag {
  readonly key: string;
  readonly von: Herkunft;
  readonly am: number;
  readonly art: Modus;
  readonly n: Groesse;
  readonly sieger: -1 | Seite; // 0 ist die eigene Seite, zu zweit Hell
  readonly gegner: string | null; // online: Name, null: Konto gelöscht
  readonly gegnerElo: number | null;
  readonly zuege: number;
  readonly wertung: Wertung | null;
  readonly gewertet: boolean; // kann auch ohne wertung stimmen, ältere Partien haben sie nicht gespeichert
  readonly b: readonly number[] | null; // nach dem Aufstellen
  readonly partie: Archivpartie | null; // null: erst beim Öffnen laden
  readonly pid: string | null; // online
}

export function ausArchiv(p: Archivpartie): Eintrag {
  const { o } = p;
  const online = o.sp === 3 ? o.online : undefined;
  return {
    key: online ? 'o-' + online.pid : 'b-' + p.id,
    von: o.sp === 3 ? 'online' : o.sp === 2 ? 'zwei' : 'bots',
    am: p.id,
    art: o.art,
    n: o.n,
    sieger: p.s,
    gegner: online?.gegner ?? null,
    gegnerElo: online?.elo ?? null,
    zuege: p.z.length,
    wertung: p.wertung ?? null,
    gewertet: !!p.wertung || !!o.gewertet,
    b: p.g.b,
    partie: p,
    pid: online?.pid ?? null,
  };
}

const SIEGER = { s: 0, r: -1, n: 1 } as const;

export function ausVerlauf(f: Vergangene): Eintrag {
  const wertung = f.vor === undefined || f.nach === undefined ? null : { vor: f.vor, nach: f.nach };
  return {
    key: 'o-' + f.pid,
    von: 'online',
    am: f.am,
    art: f.art,
    n: f.n,
    sieger: SIEGER[f.ausgang],
    gegner: f.gegnerName,
    gegnerElo: f.gegnerElo ?? null,
    zuege: f.zuege,
    wertung,
    gewertet: !!wertung,
    b: f.b ? liesFiguren(f.n, f.b) : null,
    partie: null,
    pid: f.pid,
  };
}
