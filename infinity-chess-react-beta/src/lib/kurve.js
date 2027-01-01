// Senkrechte Achse der Elo-Kurve. Sie umfasst mindestens SPANNE, sonst sähe schon +8 wie ein Sprung aus.
const SPANNE = 100;
const SCHRITTE = [25, 50, 100, 200, 500]; // Abstände der Hilfslinien
const LINIEN = 5; // höchstens so viele Abstände

// Hilfslinien von unten nach oben, die erste und letzte begrenzen die Zeichnung
export function achse(werte) {
  let unten = Math.min(...werte),
    oben = Math.max(...werte);
  const fehlt = Math.max(0, SPANNE - (oben - unten)) / 2;
  unten = Math.max(0, unten - fehlt);
  oben += fehlt;
  for (const schritt of SCHRITTE) {
    const von = Math.floor(unten / schritt),
      bis = Math.ceil(oben / schritt);
    if (bis - von <= LINIEN || schritt === SCHRITTE.at(-1))
      return Array.from({ length: bis - von + 1 }, (_, i) => (von + i) * schritt);
  }
}
