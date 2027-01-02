// Anmeldung. Platzhalter, siehe ONLINE.md.
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { geheZu } from '../../router.ts';
import { anmeldungLager } from '../../state/online.ts';

// Einmal beim Start. Lädt Firebase nur, wenn auf diesem Gerät jemand angemeldet war.
export function starteAnmeldung(): void {
  if (istOnlineVerfuegbar()) anmeldungLager.setze({ stand: 'abgemeldet' });
}

// Führt f aus, sobald jemand mit Benutzernamen angemeldet ist, und öffnet vorher die Anmeldung, wenn es sein muss.
// Wer die Anmeldung abbricht, bei dem geschieht nichts.
export function mitKonto(f: () => void): void {
  if (anmeldungLager.lies().stand === 'angemeldet') return f();
  geheZu('anmelden');
}
