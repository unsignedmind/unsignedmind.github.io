import { warte } from '../../lib/zeit.js';
import * as engine from '../../engine/index.js';
import { state } from '../../state/zustand.js';
import { zeichne } from '../../ui/ansicht.js';
import { spieleZug } from '../../ui/ton.js';

let sprungNr = 0;

// Bewegung zum Zug mv in der Stellung g, rueck: dieselbe Bewegung rückwärts
function bewege(g, mv, rueck) {
  if (!mv || mv.from < 0) return null;
  const d = engine.weglauf(g, mv);
  return rueck
    ? { to: mv.from, d: d && [-d[0], -d[1]], lang: true }
    : { to: mv.to, d, lang: true, opfer: g.b[mv.to] };
}

// Springt zu Zug i: kurz die Stellung davor, dann wird der Zug gespielt. Zu hören ist er nur beim Vorwärtsblättern.
export async function springe(i, alt = null, hoerbar = false) {
  const ich = state.rueckblick,
    nr = ++sprungNr;
  state.rueckblick.i = i;
  state.rueckblick.alt = alt;
  state.rueckblick.vorher = i < state.rueckblick.pos.length - 1;
  zeichne();
  if (!state.rueckblick.vorher) return;
  await warte(450);
  if (state.rueckblick !== ich || nr !== sprungNr) return;
  const p = state.rueckblick.pos[i];
  state.rueckblick.vorher = false;
  state.animation = bewege(p.g, alt === null ? p.m : state.rueckblick.ana[i].liste[alt]);
  if (hoerbar) spieleZug(p.g, p.m, true);
  zeichne();
}

export function blaettere(schritt) {
  const i = state.rueckblick.i,
    k = i + schritt,
    ende = state.rueckblick.pos.length - 1;
  if (k < 0 || k > ende) return;
  if (state.rueckblick.alt != null || state.rueckblick.vorher) return springe(k, null, schritt > 0); // Brett zeigt gerade nicht den gespielten Zug
  sprungNr++;
  state.rueckblick.i = k;
  if (schritt > 0) {
    const p = state.rueckblick.pos[k];
    state.animation = k < ende ? bewege(p.g, p.m) : null;
    if (k < ende) spieleZug(p.g, p.m, true);
  } else
    state.animation =
      i < ende ? bewege(state.rueckblick.pos[i].g, state.rueckblick.pos[i].m, true) : null;
  zeichne();
}
