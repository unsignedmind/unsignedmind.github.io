// Blättern im Rückblick. Gezeigt wird jeweils die Stellung nach dem Zug.
import * as engine from '../../engine/index.js';
import { baueLauf } from '../../lib/lauf.ts';
import { warte } from '../../lib/zeit.ts';
import { naechsteNr } from '../../state/bewegung.ts';
import { rueckblickLager } from '../../state/rueckblick.ts';
import type { Bewegung, LetzterZug, Rueckblick, Stellung } from '../../state/typen.ts';
import { spieleZug } from '../../ui/ton.ts';

const lauf = baueLauf();
export const brichSprungAb = lauf.brichAb;

const setze = (r: Rueckblick, bewegung: Bewegung | null) => rueckblickLager.setze({ r, bewegung });

// Bewegung zum Zug m in der Stellung g, rueck: dieselbe rückwärts
function bewege(g: Stellung, m: LetzterZug | null, rueck = false): Bewegung | null {
  if (!m || m.from < 0) return null;
  const d = engine.weglauf(g, m);
  const nr = naechsteNr();
  return rueck
    ? { nr, to: m.from, d: d && [-d[0], -d[1]], lang: true }
    : { nr, to: m.to, d: d && [d[0], d[1]], lang: true, opfer: g.b[m.to] };
}

// Springt zu Zug i: kurz die Stellung davor, dann wird der Zug gespielt, alt: statt des echten diese Alternative.
// Zu hören ist er nur beim Vorwärtsblättern.
export async function springe(i: number, alt: number | null = null, hoerbar = false) {
  const { r } = rueckblickLager.lies();
  if (!r) return;
  const gilt = lauf.beginne();
  const vorher = i < r.pos.length - 1;
  setze({ ...r, i, alt, vorher }, null);
  if (!vorher) return;
  await warte(450);
  const { r: jetzt } = rueckblickLager.lies();
  if (!gilt() || !jetzt) return;
  const { g, m } = jetzt.pos[i];
  setze({ ...jetzt, vorher: false }, bewege(g, alt === null ? m : jetzt.ana[i].liste[alt]));
  if (hoerbar && m) spieleZug(g, m, true);
}

export function blaettere(schritt: -1 | 1): void {
  const { r } = rueckblickLager.lies();
  if (!r) return;
  const { i, pos } = r;
  const k = i + schritt;
  const ende = pos.length - 1;
  if (k < 0 || k > ende) return;
  // Das Brett zeigt gerade nicht den gespielten Zug
  if (r.alt !== null || r.vorher) return void springe(k, null, schritt > 0);
  lauf.brichAb();
  const { g, m } = pos[schritt > 0 ? k : i]; // am Ende ist m leer
  setze({ ...r, i: k }, bewege(g, m, schritt < 0));
  if (schritt > 0 && m) spieleZug(g, m, true);
}
