// Womit die Dienste scheitern. Die Texte dazu stehen in den Bildschirmen.
export type Fehlerart =
  | 'nicht-verfuegbar' // keine Konfiguration oder Firebase lädt nicht
  | 'kein-netz'
  | 'abgelehnt' // die Regeln der Datenbank sagen nein
  | 'email-ungueltig'
  | 'email-vergeben'
  | 'passwort-schwach'
  | 'falsche-daten'
  | 'zu-viele-versuche'
  | 'fenster-zu' // Google-Fenster geschlossen oder blockiert
  | 'neu-anmelden' // Löschen verlangt eine frische Anmeldung
  | 'name-ungueltig'
  | 'name-vergeben'
  | 'code-unbekannt'
  | 'code-abgelaufen'
  | 'schon-besetzt'
  | 'eigene-partie'
  | 'zu-viele-partien'
  | 'version' // die Partie braucht eine andere Version der App
  | 'unbekannt';

export class Onlinefehler extends Error {
  readonly art: Fehlerart;
  constructor(art: Fehlerart, ursache?: unknown) {
    super(art, { cause: ursache });
    this.art = art;
  }
}
