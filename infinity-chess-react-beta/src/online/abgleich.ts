// Hält Kronen, Waren, Bot-Partien und Fortschritt mit dem Online-Konto gleich. Platzhalter, siehe ONLINE.md unter „Abgleich“.

// Einmal beim Start. Folgt danach anmeldungLager von selbst.
export function starteAbgleich(): void {}

// Vor dem Abmelden: wartet kurz, bis nichts mehr aussteht. false: Es bleibt etwas auf dem Gerät und wird bei der nächsten
// Anmeldung mit diesem Konto nachgereicht.
export const reicheNach = async (): Promise<boolean> => true;

// Nach dem Löschen des Kontos: entfernt alles vom Gerät, was unter seiner uid liegt
export function vergissKonto(_uid: string): void {}
