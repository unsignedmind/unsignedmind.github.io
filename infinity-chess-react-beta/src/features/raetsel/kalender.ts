// Gewählter Tag und gezeigter Monat unter „Tagesrätsel“
import { heute } from '../../lib/zeit.ts';
import { baueLager } from '../../state/lager.ts';
import { scrolleTabNachOben } from '../../ui/rahmen/bahn.ts';

interface Kalender {
  readonly tag: number | null; // sonst heute
  readonly monat: number | null; // erster Tag des gezeigten Monats, sonst der des gewählten Tages
  readonly am: number | null; // an diesem Tag wurde geblättert
}

export const kalenderLager = baueLager<Kalender>(() => ({ tag: null, monat: null, am: null }));

// Der Monat eines Tages: erster Tag, Zahl der Tage und wie viele Felder davor leer bleiben
export function monatVon(tag: number): { erster: number; tage: number; leer: number } {
  const d = new Date(tag * 864e5);
  const j = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const erster = Date.UTC(j, m, 1) / 864e5;
  return {
    erster,
    tage: new Date(Date.UTC(j, m + 1, 0)).getUTCDate(),
    leer: (((erster + 3) % 7) + 7) % 7,
  };
}

// Was der Kalender am Tag t zeigt. Ein selbst gewählter Tag bleibt über Nacht stehen, sonst geht es zurück zu heute.
export function gezeigt(z: Kalender, t: number) {
  const tag = z.tag ?? t;
  const geblaettert = z.tag !== null || z.am === t ? z.monat : null;
  return { tag, ...monatVon(geblaettert ?? tag) };
}

export const aufHeute = (): void => kalenderLager.zuruecksetzen();

export function blaettereMonat(richtung: -1 | 1): void {
  const t = heute();
  const { erster, tage } = gezeigt(kalenderLager.lies(), t);
  const monat = richtung < 0 ? monatVon(erster - 1).erster : erster + tage;
  kalenderLager.setze({ monat, am: t });
}

// Der Monat bleibt, denn gewählt wird im gezeigten
export function waehleTag(tag: number): void {
  kalenderLager.setze({ tag, monat: monatVon(tag).erster });
  scrolleTabNachOben('raetsel');
}
