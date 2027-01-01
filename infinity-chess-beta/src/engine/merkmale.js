// Was in einer beendeten Partie geschehen ist, aus Sicht von Hell (Seite 0). Daraus leiten sich die Erfolge ab.
import { setzen, zahl } from './regeln.js';
import { raender } from './uebung.js';
import { weglauf } from './wege.js';

// stellungen: [{g, letzt}] in Reihenfolge, letzt ist der Zug {from, to, t} dorthin, null beim Aufstellen und Aussetzen
export function merkmale(stellungen) {
  const spiel = stellungen.filter(({ g }) => !setzen(g)),
    m = {
      zuege: 0, // eigene Züge, ausgesetzte zählen mit
      rand: 0, // Schläge über den Rand
      ecke: false, // davon einer über zwei Ränder zugleich
      springer: false, // davon einer mit dem Springer
      portal: false, // durch ein Portal geschlagen
      damen: 0, // umgewandelte Bauern
      nurBauern: false, // mit nichts als Bauern begonnen
      bauernzuege: true, // nur Bauern und die Damen daraus gezogen
      rueckstand: 0, // so viele Figuren weniger, auch nach der eigenen Antwort noch
      verluste: 0,
      figuren: 0, // am Ende noch auf dem Brett
    };
  if (!spiel.length) return m;
  const anfang = spiel[0].g,
    schluss = spiel.at(-1).g,
    verluste = (g, p) => g.max[p] - zahl(g, p);
  m.nurBauern = anfang.b.every((x) => x <= 1);
  m.verluste = verluste(schluss, 0);
  m.figuren = zahl(schluss, 0);
  // Felder der aus Bauern entstandenen Damen
  const neueDamen = new Set();
  for (let i = 1; i < spiel.length; i++) {
    const { g } = spiel[i - 1],
      { g: danach, letzt: zug } = spiel[i];
    if (g.turn) {
      if (zug) neueDamen.delete(zug.to); // geschlagen
      continue;
    }
    m.zuege++;
    // Nur wer selbst mehr verloren hat, liegt zurück: Im Armee-Modus beginnen die Seiten verschieden groß
    if (verluste(danach, 0) > verluste(danach, 1))
      m.rueckstand = Math.max(m.rueckstand, zahl(danach, 1) - zahl(danach, 0));
    if (!zug) continue;
    if (zug.t !== 1 && !neueDamen.has(zug.from)) m.bauernzuege = false;
    if (neueDamen.delete(zug.from)) neueDamen.add(zug.to);
    if (zug.t === 1 && danach.b[zug.to] === 5) {
      m.damen++;
      neueDamen.add(zug.to);
    }
    if (!g.b[zug.to]) continue;
    const weg = weglauf(g, zug);
    if (!weg) {
      m.portal = true;
      continue;
    }
    const n = raender(g.f.n, zug.from, weg).length;
    if (!n) continue;
    m.rand++;
    if (n > 1) m.ecke = true;
    if (zug.t === 2) m.springer = true;
  }
  return m;
}
