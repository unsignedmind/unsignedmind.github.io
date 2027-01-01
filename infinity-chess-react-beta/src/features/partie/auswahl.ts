// Auswahl am Tisch der Partie. Ansicht und Aktionen lesen Handfigur, Blick und Vorschau nur über gueltigeAuswahl.
import * as engine from '../../engine/index.js';
import { erlaubteZuege, mitCoach } from '../../state/abfragen.ts';
import { partieLager } from '../../state/partie.ts';
import { tischLager, type Tisch } from '../../state/tisch.ts';
import type { Auswahl, Partie, Zug } from '../../state/typen.ts';
import { uhrLager } from '../../state/uhr.ts';

export type Tischwahl = Auswahl & Pick<Tisch, 'hand'>;

// Verwirft Handfigur, Blick und Vorschau, die zur Stellung nicht mehr passen. zs: erlaubte Züge
export function gueltigeAuswahl(
  partie: Partie,
  { auswahl, blick, probe, hand }: Tischwahl,
  zs: readonly Zug[],
): Tischwahl {
  const { g } = partie;
  const coach = mitCoach(partie);
  const setz = engine.setzen(g);
  const vorrat = g.hand[g.turn];
  const figur = !setz || vorrat[hand] ? hand : ([4, 3, 2, 5, 1].find((t) => vorrat[t]) ?? 0);
  const passt = setz && coach && zs.some((m) => m.t === figur && m.to === probe);
  return {
    auswahl,
    hand: figur,
    blick: blick !== null && coach && g.b[blick] < 0 ? blick : null,
    probe: passt ? probe : null,
  };
}

// Die Lage für eine Aktion, frisch aus den Lagern
export function liesLage() {
  const { partie } = partieLager.lies();
  const zs = erlaubteZuege(partie, uhrLager.lies().vorMs);
  const tisch = tischLager.lies();
  return { partie, zs, tisch, wahl: gueltigeAuswahl(partie, tisch, zs) };
}

// Hält die bereinigte Auswahl fest, nach jeder neuen Stellung: Eine ausgegangene Handfigur bleibt abgewählt
export const bereinigeAuswahl = (): void => tischLager.setze(liesLage().wahl);
