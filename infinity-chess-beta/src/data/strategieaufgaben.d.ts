// Stellung, gute Züge, schlechte Züge mit Antwort, bei laufen dazu der Zug des Bauern.
// Bei vorsprung und remis: Stellung, Figuren am Anfang, Halbzüge ohne Schlagen.
export type Zugaufgabe = readonly [stellung: string, gut: string, schlecht: string, bauer?: string];
export type Halteaufgabe = readonly [
  stellung: string,
  max: readonly [number, number],
  ruhe: number,
];
export const STRATEGIEAUFGABEN: Readonly<Record<string, readonly (Zugaufgabe | Halteaufgabe)[]>>;
