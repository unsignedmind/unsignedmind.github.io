// Tippen auf Figuren, gemeinsam für Partie und Tagesrätsel. Reine Funktionen: alte Auswahl hinein, neue heraus.
import type { Auswahl, Rat, Stellung, Zug } from './typen.ts';

type Wahl = Pick<Auswahl, 'auswahl' | 'blick'>;

// Gegnerische Figur ansehen. fertig: Der Tipp ist damit erledigt. Schlagen hat Vorrang.
// setz: Es wird noch aufgestellt. rat: Nach dem Blick ist seine Figur wieder gewählt (nur in der Partie).
export function betrachteGegner(
  alt: Wahl,
  g: Stellung,
  s: number,
  zs: readonly Zug[],
  { setz = false, rat = null }: { setz?: boolean; rat?: Rat | null } = {},
): { wahl: Wahl; fertig: boolean } {
  const { auswahl, blick } = alt;
  if (blick === null && auswahl !== null && zs.some((m) => m.from === auswahl && m.to === s))
    return { wahl: { auswahl, blick }, fertig: false };
  if (g.b[s] < 0 && blick !== s) return { wahl: { auswahl: null, blick: s }, fertig: true };
  if (blick === null) return { wahl: { auswahl, blick }, fertig: false };
  // Blick beenden. Ein Tipp auf eine eigene Figur wählt sie gleich an.
  if (g.b[s] > 0 && !setz) return { wahl: { auswahl: null, blick: null }, fertig: false };
  const ratsfigur = rat && rat.m.from >= 0 ? rat.m.from : auswahl;
  return { wahl: { auswahl: ratsfigur, blick: null }, fertig: true };
}

// Wählt eine eigene Figur an oder ab. zug ist gesetzt, wenn s ein Ziel der gewählten Figur ist.
export function waehleFigur(
  auswahl: number | null,
  g: Stellung,
  s: number,
  zs: readonly Zug[],
): { auswahl: number | null; zug: Zug | null } {
  const zug = auswahl === null ? null : zs.find((m) => m.from === auswahl && m.to === s);
  if (zug) return { auswahl, zug };
  const x = g.b[s];
  const eigene = x && (x < 0 ? 1 : 0) === g.turn;
  return { auswahl: eigene && auswahl !== s ? s : null, zug: null };
}
