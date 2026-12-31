// Stufen eines Tipps {m, statt, stufe}: 1 Denkanstoß, 2 Zug und Grund, 3 Vergleich mit einem verlockenden anderen Zug
import { L } from '../../i18n/sprache.js';

export const letzteStufe = (rat) => (rat.statt ? 3 : 2);

export const tippKnopf = (rat, anfang) =>
  !rat
    ? anfang
    : rat.stufe === 1
      ? L('Zug zeigen', 'Show move')
      : rat.statt
        ? L('Vergleich', 'Compare')
        : anfang;

// Markierungen für maleBrett
export function tippMarken(rat) {
  if (!rat) return {};
  const { m, statt, stufe } = rat;
  return {
    rat: { from: m.from, to: stufe > 1 ? m.to : -1 },
    statt: stufe > 2 ? [statt.m.from, statt.m.to] : null,
  };
}
