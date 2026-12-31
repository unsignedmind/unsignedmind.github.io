import * as engine from '../../engine/index.js';
import { STARTS } from '../../data/startstellungen.js';

// Geprüfte Stellung für den Modus „Zufallsstart“. Spalten verschieben und spiegeln ändert auf einem Brett ohne Rand
// nichts an der Stärke, ergibt aber viele verschiedene Bretter.
export function zufallsstart(n, start) {
  const versatz = (Math.random() * n) | 0;
  const spiegeln = Math.random() < 0.5;
  const auswahl = STARTS[n];
  const vorlage = engine.liesFiguren(auswahl[(Math.random() * auswahl.length) | 0]);
  const b = Array(n * n).fill(0);
  vorlage.forEach((x, i) => {
    let zeile = (i / n) | 0;
    let spalte = ((i % n) + versatz) % n;
    if (spiegeln) spalte = n - 1 - spalte;
    if (start) zeile = n - 1 - zeile; // zieht Dunkel zuerst: Seiten tauschen
    b[zeile * n + spalte] = start ? -x || 0 : x;
  });
  return engine.stellung(engine.feld(n), b, start);
}
