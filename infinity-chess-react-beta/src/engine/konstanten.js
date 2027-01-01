// Figurenarten: 1 Bauer, 2 Springer, 3 Läufer, 4 Turm, 5 Dame. Listen je Art haben deshalb an Stelle 0 einen Platzhalter.
// Einträge mit 5, 6 und 7 gelten je Brettgröße.

// So viele Halbzüge ohne Schlagen beenden die Partie
export const QUIET = 20;

// Bewertung einer gewonnenen Stellung
export const WIN = 100000;

// Figurenwerte für die Suche
export const WERT = [0, 120, 230, 230, 240, 400];

export const ARTEN = [1, 2, 3, 4, 5];

// Startaufstellung: Anzahl je Art
export const SATZ = { 5: [0, 2, 1, 1, 1, 0], 6: [0, 3, 1, 2, 1, 0], 7: [0, 3, 2, 2, 2, 0] };

// Armee-Modus: Preis je Art, Budget und Höchstzahl an Figuren
export const PREIS = [0, 2, 3, 3, 3, 4];

export const BUDGET = { 5: 13, 6: 18, 7: 24 };

export const MAXFIG = { 5: 7, 6: 9, 7: 12 };

// Ausgleich für die Seite, die nicht zuerst zieht: Bauern, im Armee-Modus Punkte
export const KOMP = {
  klassisch: { 5: 1, 6: 1, 7: 1 },
  sonder: { 5: 1, 6: 1, 7: 1 },
  blind: { 5: 1, 6: 1, 7: 1 },
  armee: { 5: 2, 6: 2, 7: 2 },
};

const GERADE = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const SCHRAEG = [
  [1, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
];
export const RICHTUNGEN = { 3: SCHRAEG, 4: GERADE, 5: [...GERADE, ...SCHRAEG] };

export const SPRINGER = [
  [1, 2],
  [1, -2],
  [-1, 2],
  [-1, -2],
  [2, 1],
  [2, -1],
  [-2, 1],
  [-2, -1],
];

// Bekannte Punkte auf der Stärkeskala des Bots, dazwischen ist jeder Wert erlaubt
export const STAERKE = { anfaenger: 0, leicht: 1, mittel: 2, voll: 5 };
