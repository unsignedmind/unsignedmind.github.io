// Elo-Rechnung für den Spieler. Die Werte der Bots stehen fest.
export const ANFANGS_ELO = 800;
export const TIEFSTE_ELO = 100;
const PLATZIERUNG = 10; // so viele Partien zählen am Anfang doppelt
export const FAKTOR = 24; // höchster Gewinn oder Verlust danach

// Erwartete Punkte gegen einen Gegner: 1 sicherer Sieg, 0 sichere Niederlage
export const erwartung = (elo, gegner) => 1 / (1 + 10 ** ((gegner - elo) / 400));

// Neue Elo nach einer Partie. punkte: 1 Sieg, 0.5 Remis, 0 Niederlage; partien: bisher gewertete
export function neueElo(elo, gegner, punkte, partien) {
  const k = partien < PLATZIERUNG ? 2 * FAKTOR : FAKTOR;
  return Math.max(TIEFSTE_ELO, elo + Math.round(k * (punkte - erwartung(elo, gegner))));
}
