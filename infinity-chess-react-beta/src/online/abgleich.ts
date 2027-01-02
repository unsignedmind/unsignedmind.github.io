// Hält Kronen, Waren, Bot-Partien und Fortschritt mit dem Online-Konto gleich. Platzhalter, siehe ONLINE.md unter „Abgleich“.
import { archiv, type Archivpartie } from '../stand/archiv.ts';

// Einmal beim Start. Folgt danach anmeldungLager von selbst.
export function starteAbgleich(): void {}

// Vor dem Abmelden: wartet kurz, bis nichts mehr aussteht. false: Es bleibt etwas auf dem Gerät und wird bei der nächsten
// Anmeldung mit diesem Konto nachgereicht.
export const reicheNach = async (): Promise<boolean> => true;

// Nach dem Löschen des Kontos: entfernt alles vom Gerät, was unter seiner uid liegt
export function vergissKonto(_uid: string): void {}

// Bot-Partien und Partien zu zweit, neueste zuerst, für die Partienliste. vor: id der letzten schon gezeigten. Wirft nie.
// vollstaendig false: kein Netz, es kam nur, was auf dem Gerät liegt.
export interface Seite {
  readonly partien: readonly Archivpartie[];
  readonly mehr: boolean;
  readonly vollstaendig: boolean;
}
export async function ladeBotpartien(o: { vor?: number; hoechstens: number }): Promise<Seite> {
  const { vor = Infinity, hoechstens } = o;
  const alle = archiv.lies().filter((p) => p.o.sp !== 3 && p.id < vor);
  return {
    partien: alle.slice(0, hoechstens),
    mehr: alle.length > hoechstens,
    vollstaendig: true,
  };
}
