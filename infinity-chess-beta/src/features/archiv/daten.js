import * as engine from '../../engine/index.js';
import { lies, SCHLUESSEL, schreibe } from '../../state/speicher.js';
import { state } from '../../state/zustand.js';

// Archiv: jede beendete Partie, gespeichert als Stellung nach dem Aufstellen plus Züge
const HOECHSTENS = 60;
export let partien = lies(SCHLUESSEL.partien, []);

// Legt die Partie ab, wenn sie zu Ende ist
export function archiviere() {
  const e = engine.ende(state.partie.g);
  if (!e || !state.partie.da) return;
  const i0 = state.partie.hist.findIndex((h) => !engine.setzen(h.g));
  if (i0 < 0) return;
  if (!state.partie.pid) state.partie.pid = Date.now(); // nach „Rückgängig“ ersetzt der neue Ausgang den alten
  const g = state.partie.hist[i0].g,
    z = [...state.partie.hist.slice(i0 + 1), state.partie].map((h) =>
      h.letzt ? [h.letzt.from, h.letzt.to] : 0,
    );
  partien = [
    {
      id: state.partie.pid,
      o: state.partie.o,
      g: { f: g.f, b: g.b, turn: g.turn, start: g.start, max: g.max },
      z,
      s: e.sieger,
      auf: state.partie.g.auf, // fehlt, wenn die Partie zu Ende gespielt ist
      v: !!state.partie.variante,
      zurueck: !!state.partie.zurueck, // mit „Rückgängig“ gespielt, fehlt bei älteren Partien
    },
    ...partien.filter((p) => p.id !== state.partie.pid),
  ].slice(0, HOECHSTENS);
  schreibe(SCHLUESSEL.partien, partien);
}

// Spielt eine gespeicherte Partie nach und liefert sie im Format von state.partie
export function spieleNach(p) {
  const g = { ...p.g, b: p.g.b.slice(), hand: engine.leereHaende(), quiet: 0, blind: false },
    q = { g, o: p.o, hist: [], letzt: null, weg: [[], []], variante: p.v, zurueck: p.zurueck };
  for (const z of p.z) {
    q.hist.push({ g: engine.kopie(g), letzt: q.letzt, weg: q.weg.map((a) => a.slice()) });
    const m = z ? { from: z[0], to: z[1], t: Math.abs(g.b[z[0]]) } : { from: -2, to: -2, t: 0 },
      alt = z ? g.b[z[1]] : 0;
    if (alt) q.weg[alt < 0 ? 1 : 0].push(Math.abs(alt));
    engine.mach(g, m);
    q.letzt = z ? m : null;
  }
  if (p.auf < 0) engine.einigeRemis(g);
  else if (p.auf !== undefined) engine.gibAuf(g, p.auf);
  return q;
}
