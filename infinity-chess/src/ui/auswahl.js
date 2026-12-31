// Tippen auf Figuren, gemeinsam für Partie und Tagesrätsel
import { state } from '../state/zustand.js';

// Gegnerische Figur ansehen. Liefert true, wenn der Tipp damit erledigt ist. Schlagen hat Vorrang.
export function betrachteGegner(g, s, zs, setz) {
  if (
    state.blick === null &&
    state.auswahl !== null &&
    zs.some((m) => m.from === state.auswahl && m.to === s)
  )
    return false;
  if (g.b[s] < 0 && state.blick !== s) {
    state.blick = s;
    state.auswahl = null;
    return true;
  }
  if (state.blick === null) return false;
  state.blick = null;
  if (!state.raetsel && state.rat && state.rat.m.from >= 0) state.auswahl = state.rat.m.from;
  if (!(g.b[s] > 0 && !setz)) return true;
  state.auswahl = null;
  return false;
}

// Wählt eine eigene Figur an oder ab. Liefert den Zug, wenn s ein Ziel der gewählten Figur ist.
export function waehleFigur(g, s, zs) {
  const m = state.auswahl !== null && zs.find((m) => m.from === state.auswahl && m.to === s);
  if (m) return m;
  const x = g.b[s];
  state.auswahl = x && (x < 0 ? 1 : 0) === g.turn && state.auswahl !== s ? s : null;
  return null;
}
