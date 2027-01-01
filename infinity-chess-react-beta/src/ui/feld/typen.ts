import type { ReactNode } from 'react';
import type { Einstellung, Seite, Stellung } from '../../state/typen.ts';
import type { SYMBOLE } from './symbole.ts';

export type Meldung = readonly [titel: string, unterzeile: string];
export type AktionsId = Exclude<keyof typeof SYMBOLE, 'zoomrein'>;

// Knopf unter dem Brett
export interface Aktion {
  id: AktionsId;
  text: string;
  zu?: boolean; // gesperrt
  haupt?: boolean; // hervorgehoben
  symbol?: keyof typeof SYMBOLE; // sonst das zur id
  tut(): void;
}
// Falsche Werte werden übergangen
export type Aktionsliste = readonly (Aktion | false | null | undefined)[];

// Sprechblase des Coaches
export interface BlasenInhalt {
  titel: string;
  text?: ReactNode;
  fuss?: string;
  knopf?: AktionsId; // auf diesen zeigt sie
  zu?(): void; // schließt sie über das Kreuz, ohne zu gibt es keines
}

// Leiste einer Seite: Name, Figurenzahl, Figuren auf der Hand oder geschlagene
export interface SeiteProps {
  q: Seite;
  g: Stellung;
  name: string;
  dran: boolean;
  an?: boolean; // Figuren auf der Hand lassen sich wählen
  hand?: number; // gewählte Figurenart
  aufHand?(t: number): void;
  weg?: readonly number[]; // geschlagene Figuren
  gesichtVon?: Einstellung;
  versteckt?: boolean; // aufgestellt, aber noch verdeckt
}
