// Buchungen für das Online-Konto: Kronen, Käufe und Bot-Partien zählen auf allen Geräten, jede genau einmal.
// Platzhalter, Verhalten und Datenmodell stehen in ONLINE.md unter „Abgleich“.
import { lohn, type Ergebnis, type Lohn } from '../lib/kronen.js';
import type { Archivpartie } from './archiv.ts';
import type { Brettart } from './elo.ts';

// Was ein Gast mitbringt. Erfolge, Rätsel und Lernen gehören nicht dazu, sie lassen sich beliebig oft zusammenführen.
export interface Gaststand {
  readonly waren: readonly string[];
  readonly statistik: unknown;
  readonly elo: unknown;
}

// id ist die Kennung in der Datenbank. kronen stehen mit der Buchung fest und werden nie neu berechnet.
interface Posten {
  readonly id: string;
  readonly kronen: number;
  readonly am: number; // Zeit am Gerät
}
export type Buchung = Posten &
  (
    | {
        readonly art: 'bot'; // p-<gerät>-<Kennung im Archiv>
        readonly tag: number; // siehe heute()
        readonly ausgang: Ergebnis;
        readonly brett: Brettart;
        readonly gegner: number; // Elo des Bots
        readonly gewertet: boolean;
        readonly coach: boolean;
      }
    | { readonly art: 'online'; readonly tag: number; readonly sieg: boolean } // o-<pid>
    | { readonly art: 'raetsel'; readonly tag: number } // r-<Schlüssel der Lösung>
    | { readonly art: 'ware' } // w-<Schlüssel der Ware>, kronen negativ
    | { readonly art: 'archiv'; readonly partie: Archivpartie } // a-<gerät>-<Kennung>, kronen 0
    | { readonly art: 'gast'; readonly stand: Gaststand } // g-<Kennung des Gast-Stands>
  );

// PARTIE ruft das nach jedem endgültigen Ergebnis mit Wertung auf, auch wiederholt: Je pid zählt es einmal.
// Liefert die Aufstellung für die Anzeige, null ohne Kronen.
// TODO ABGLEICH: buchen. Bis dahin wird nur gerechnet.
export const bucheOnlinepartie = (p: {
  readonly pid: string;
  readonly ausgang: Ergebnis;
  readonly gegnerElo: number;
}): Lohn | null =>
  lohn({ ausgang: p.ausgang, elo: p.gegnerElo, gewertet: true, coach: false, siege: 0 });
