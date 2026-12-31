// Coach in der Partie: Tipps in Stufen und Kommentare zu den eigenen Zügen
import * as engine from '../../engine/index.js';
import { rechne } from '../../engine/rechner.js';
import { erlaubteZuege, mitCoach, state } from '../../state/zustand.js';
import { zeichne } from '../../ui/ansicht.js';
import { kommentar } from '../coach/text.js';
import { letzteStufe } from '../coach/tipp.js';

let ratNr = 0;

export function verwirfRat() {
  state.rat = null;
  state.ratSucht = false;
  state.kommentar = null;
  ratNr++;
}

// Sucht den besten Zug und zeigt ihn ab der gewünschten Stufe. Beim Aufstellen gibt es nur Zug und Grund.
export async function holeRat(stufe = 2) {
  if (!mitCoach() || state.rat || state.ratSucht || state.bildschirm !== 'partie') return;
  const zs = erlaubteZuege();
  if (!zs.length || zs[0].from === -2) return;
  state.ratSucht = true;
  const id = ++ratNr;
  const { g } = state.partie;
  zeichne();
  const setz = engine.setzen(g);
  const r = setz
    ? { m: await rechne('bot', g, engine.STAERKE.voll), statt: null }
    : await rechne('rate', g, 0);
  if (id !== ratNr) return;
  state.ratSucht = false;
  state.kommentar = null;
  state.rat = { ...r, stufe: setz ? 2 : stufe };
  if (setz) state.hand = r.m.t;
  else if (state.blick === null) state.auswahl = r.m.from;
  zeichne();
}

// Knopf „Tipp“: erst ein Denkanstoß, dann Zug und Grund, dann der Vergleich
export function naechsterTipp() {
  if (!state.rat) return holeRat(1);
  if (state.rat.stufe >= letzteStufe(state.rat)) return;
  state.rat.stufe++;
  state.blick = null;
  if (state.rat.m.from >= 0) state.auswahl = state.rat.m.from;
  zeichne();
}

// Lohnt sich ein Kommentar zu diesem Zug? Vorgesagte Züge lobt der Coach nicht.
export function willKommentieren(m) {
  const { rat, partie } = state;
  const vorgesagt = rat?.stufe > 1 && rat.m.from === m.from && rat.m.to === m.to;
  return (
    mitCoach() && !partie.g.turn && m.from >= 0 && !vorgesagt && engine.zuege(partie.g).length > 1
  );
}

// Beurteilt den gerade gespielten Zug m aus der Stellung g
export async function kommentiere(g, m) {
  const id = ratNr;
  const u = await rechne('beurteile', g, m);
  if (id !== ratNr || state.rat) return;
  state.kommentar = kommentar(g, m, u, true);
  if (state.kommentar) zeichne();
}
