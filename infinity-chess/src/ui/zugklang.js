// Entscheidet, wie etwas klingt. Ohne Web Audio, damit es sich prüfen lässt.
import * as engine from '../engine/index.js';

// Im Stereobild: wo der Zug das Brett verlässt und wo er wieder hereinkommt. Oben und unten bleiben in der Mitte.
const SEITEN = { l: [-1, 1], r: [1, -1] };

// Klang des Zugs m in der Stellung g davor: {name, rand null oder Stereobild, dame, tief}, null beim Aussetzen
export function zugklang(g, m) {
  if (!m || m.from === -2) return null;
  const tief = g.turn === 1; // Dunkel, gegen den Bot also der Gegner
  if (m.from < 0) return { name: 'setzen', rand: null, dame: false, tief };
  const weg = engine.weglauf(g, m),
    raender = weg ? engine.raender(g.f.n, m.from, weg) : [],
    quer = raender.find((r) => SEITEN[r]),
    danach = engine.kopie(g);
  engine.mach(danach, m);
  return {
    name: g.b[m.to] ? 'schlagen' : 'ziehen',
    rand: raender.length ? SEITEN[quer] || [0, 0] : null,
    dame: m.t === 1 && Math.abs(danach.b[m.to]) === 5,
    tief,
  };
}

// Klang zum Ende e aus engine.ende. Zu zweit gewinnt immer jemand, der zuhört.
export const endklang = (e, gegenBot) =>
  e.sieger < 0 ? 'remis' : gegenBot && e.sieger === 1 ? 'niederlage' : 'sieg';

// Stimmung des Bots je ereignis aus features/partie/spruch.js: 1 froh, 0 neutral, -1 geknickt. Was fehlt, bleibt stumm,
// sonst gäbe es nach jedem ruhigen Zug einen Laut.
export const STIMMUNG = {
  beginn: 0,
  schlaegt: 1,
  rand: 1,
  dame: 1,
  verlust: -1,
  sieg: 1,
  niederlage: -1,
  remis: 0,
};
