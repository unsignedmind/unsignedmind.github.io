import { aktiviereFeld, fuerJedesZiel } from './brett.js';
import { ende, erzeugeZuege, fuehreAus, kopie, zahl } from './regeln.js';

const seite = (x) => (x < 0 ? 1 : 0);

// Alle Felder, die die Seite p angreift oder deckt
function angriffe(b, p) {
  const z = new Set();
  b.forEach((x, s) => {
    if (x && seite(x) === p) fuerJedesZiel(b, s, (q) => z.add(q));
  });
  return z;
}

// Kann die Figur auf s nach jeder Antwort noch etwas schlagen?
function schlaegtDanach(h, s) {
  if (ende(h)) return false;
  return erzeugeZuege(h).every((antwort) => {
    const k = kopie(h);
    fuehreAus(k, antwort);
    return !ende(k) && erzeugeZuege(k, true).some((m) => m.from === s);
  });
}

// Was ein Zug auf dem Brett bewirkt, als nachprüfbare Tatsachen für die Begründung
export function folgen(g0, m) {
  aktiviereFeld(g0.f);
  const g = kopie(g0),
    h = kopie(g0),
    p = g.turn,
    setzt = m.from < 0;
  fuehreAus(h, m);
  const vor = angriffe(g.b, 1 - p),
    nach = angriffe(h.b, 1 - p),
    deckVor = angriffe(g.b, p),
    deckNach = angriffe(h.b, p),
    ziele = new Set();
  fuerJedesZiel(h.b, m.to, (z) => {
    if (h.b[z] && seite(h.b[z]) !== p) ziele.add(z);
  });
  const deckt = h.b.findIndex(
    (x, s) =>
      s !== m.to && x && seite(x) === p && nach.has(s) && deckNach.has(s) && !deckVor.has(s),
  );
  return {
    opfer: setzt ? 0 : Math.abs(g.b[m.to]),
    dame: Math.abs(h.b[m.to]) !== m.t,
    flucht: !setzt && vor.has(m.from) && !nach.has(m.to),
    ziele: [...ziele].map((z) => Math.abs(h.b[z])), // angegriffene Figuren
    deckt: deckt < 0 ? 0 : Math.abs(h.b[deckt]),
    sicher: !nach.has(m.to),
    gedeckt: deckNach.has(m.to) && zahl(h, p) > 2,
    bleibtDran: !setzt && ziele.size > 1 && schlaegtDanach(h, m.to),
  };
}
