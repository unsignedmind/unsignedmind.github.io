export const ANFANGS_ELO: number;
export const TIEFSTE_ELO: number;
export const FAKTOR: number;
export function erwartung(elo: number, gegner: number): number;
export function neueElo(elo: number, gegner: number, punkte: number, partien: number): number;
