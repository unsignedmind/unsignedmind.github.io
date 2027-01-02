// Die einzige Stelle für den Zugang zu Firebase. null schaltet Online ab.
// Aus der Firebase-Konsole unter Projekteinstellungen, Allgemein, Meine Apps übernehmen. Die Werte sind öffentlich, den
// Schutz übernehmen die Regeln der Datenbank. databaseURL muss dabei sein.
export interface Firebasekonfig {
  readonly apiKey: string;
  readonly authDomain: string;
  readonly databaseURL: string;
  readonly projectId: string;
  readonly appId: string;
}

const KONFIG: Firebasekonfig | null = null;

// ---- Emulator, startet mit tools/emulator.mjs
export const EMULATOR_PROJEKT = 'demo-infinity-chess';

export interface Emulator {
  readonly datenbank: string; // Host und Port
  readonly anmeldung: string;
}

// Im Browser setzt Vite die Variablen ein, in den Tests stehen sie in der Umgebung
function liesEmulator(): Emulator | null {
  const umgebung = (import.meta.env ?? globalThis.process?.env ?? {}) as Record<string, unknown>;
  const datenbank = umgebung.VITE_EMULATOR_DATENBANK;
  const anmeldung = umgebung.VITE_EMULATOR_ANMELDUNG;
  return typeof datenbank === 'string' && typeof anmeldung === 'string'
    ? { datenbank, anmeldung }
    : null;
}
export const EMULATOR = liesEmulator();

export const konfig = (): Firebasekonfig | null =>
  EMULATOR
    ? {
        apiKey: 'demo',
        authDomain: 'localhost',
        // Die Regeln gelten im Emulator nur für diesen Namensraum, jeder andere ist für alle offen
        databaseURL: `http://${EMULATOR.datenbank}?ns=${EMULATOR_PROJEKT}-default-rtdb`,
        projectId: EMULATOR_PROJEKT,
        appId: 'demo',
      }
    : KONFIG;

export const istOnlineVerfuegbar = (): boolean => konfig() !== null;
