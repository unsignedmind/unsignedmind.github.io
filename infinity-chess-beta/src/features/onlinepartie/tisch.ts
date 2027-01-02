// Was auf dem Spielfeld der Online-Partie gerade gewählt oder gezeigt wird. Eigenes Lager: Die Partie gegen den Bot läuft
// im Hintergrund weiter und benutzt state/tisch.ts.
import { baueLager } from '../../state/lager.ts';
import type { Bewegung, Konfettistueck } from '../../state/typen.ts';

interface Onlinetisch {
  readonly auswahl: number | null; // Feld der gewählten eigenen Figur
  readonly hand: number; // Figurenart, die als Nächstes gesetzt wird
  readonly bewegung: Bewegung | null;
  readonly endeZu: boolean; // Ergebnis weggetippt
  readonly konfetti: readonly Konfettistueck[];
  // Meldung zu einem Zug, gilt bis danach zweimal gezogen wurde
  readonly hinweis: { readonly pid: string; readonly n: number; readonly text: string } | null;
}
export const onlinetischLager = baueLager<Onlinetisch>(() => ({
  auswahl: null,
  hand: 4,
  bewegung: null,
  endeZu: false,
  konfetti: [],
  hinweis: null,
}));

export const blendeEndeAus = (): void => onlinetischLager.setze({ endeZu: true });

// Tickt, solange jemand angemeldet ist. Nur Anzeigen, die davon abhängen, abonnieren es.
export const zeitLager = baueLager(() => ({
  jetzt: 0, // Serverzeit
  getrennt: false, // seit einigen Sekunden ohne Verbindung
}));
