// Stufen eines Tipps: 1 Denkanstoß, 2 Zug und Grund, 3 Vergleich mit einem verlockenden anderen Zug.
// zu: Sprechblase weggeklickt. Die Markierungen bleiben, der Knopf holt sie in derselben Stufe zurück.
import { L } from '../i18n/sprache.ts';
import type { Rat } from '../state/typen.ts';

export const letzteStufe = (rat: Rat): number => (rat.statt ? 3 : 2);

// Gibt es hinter dem Knopf nichts mehr?
export const tippFertig = (rat: Rat | null): boolean =>
  !!rat && !rat.zu && rat.stufe >= letzteStufe(rat);

export const tippKnopf = (rat: Rat | null, anfang: string): string =>
  !rat || rat.zu
    ? anfang
    : rat.stufe === 1
      ? L('Zug zeigen', 'Show move')
      : rat.statt
        ? L('Vergleich', 'Compare')
        : anfang;

// Markierungen für das Brett
export function tippMarken(rat: Rat | null): {
  rat?: { from: number; to: number };
  statt?: readonly number[] | null;
} {
  if (!rat) return {};
  const { m, statt, stufe } = rat;
  return {
    rat: { from: m.from, to: stufe > 1 ? m.to : -1 },
    statt: stufe > 2 && statt ? [statt.m.from, statt.m.to] : null,
  };
}
