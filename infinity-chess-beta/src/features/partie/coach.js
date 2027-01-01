// Coach in der Partie: Tipps in Stufen und Kommentare zu den eigenen Zügen
import * as engine from '../../engine/index.js';
import { rechne } from '../../engine/rechner.js';
import { erlaubteZuege, mitCoach, state } from '../../state/zustand.js';
import { zeichne } from '../../ui/ansicht.js';
import { aussichtslos, kommentar, wendeText } from '../coach/text.js';
import { letzteStufe } from '../coach/tipp.js';
import { findeWende, istVerloren } from '../coach/wende.js';

let ratNr = 0;

export function verwirfRat() {
  state.rat = null;
  state.ratSucht = false;
  state.wendeSucht = false;
  state.kommentar = null;
  ratNr++;
}

// Sucht den besten Zug und zeigt ihn ab der gewünschten Stufe. Beim Aufstellen gibt es nur Zug und Grund.
export async function holeRat(stufe = 2) {
  if (!mitCoach() || state.rat || state.ratSucht || state.bildschirm !== 'partie') return;
  const zs = erlaubteZuege();
  if (!zs.length || zs[0].from === -2) return;
  state.ratSucht = true;
  state.wendeSucht = false;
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
  if (!setz) state.partie.verloren = istVerloren(r.m.w);
  if (setz) state.hand = r.m.t;
  else if (state.blick === null) state.auswahl = r.m.from;
  zeichne();
}

// Knopf „Tipp“: erst ein Denkanstoß, dann Zug und Grund, dann der Vergleich
export function naechsterTipp() {
  if (!state.rat) return holeRat(1);
  if (state.rat.zu) {
    state.rat.zu = false;
    state.blick = null;
    return zeichne();
  }
  if (state.rat.stufe >= letzteStufe(state.rat)) return;
  state.rat.stufe++;
  state.blick = null;
  if (state.rat.m.from >= 0) state.auswahl = state.rat.m.from;
  zeichne();
}

// Kreuz in der Sprechblase
export function schliesseBlase() {
  if (state.rat) state.rat.zu = true;
  state.kommentar = null;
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
  const wusste = state.partie.verloren;
  state.partie.verloren = istVerloren(u.ges ?? u.w);
  state.kommentar = kommentar(g, m, u, true);
  // Schon vor diesem Zug verloren: einmal sagen, danach genügt der Knopf
  if (istVerloren(u.w) && !wusste) state.kommentar = aussichtslos();
  if (state.kommentar || state.partie.verloren !== wusste) zeichne();
}

// Sucht den entscheidenden Zug: {i Platz in hist, text}, null nach einem Abbruch
export async function wendeGesucht() {
  if (state.wendeSucht) return null;
  const { hist, letzt } = state.partie,
    id = ++ratNr,
    zuege = hist
      .map((h, i) => ({ g: h.g, i, m: (hist[i + 1] ?? { letzt }).letzt }))
      .filter(({ g, m }) => m && !g.turn && !engine.setzen(g));
  if (!zuege.length) return null;
  state.ratSucht = false;
  state.wendeSucht = true;
  zeichne();
  const k = await findeWende(zuege, () => id === ratNr);
  if (k === null) return null;
  state.wendeSucht = false;
  const { g, i, m } = zuege[Math.max(0, k)];
  return { i, text: wendeText(g, k < 0 ? null : m) };
}
