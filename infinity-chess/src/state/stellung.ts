// Züge ausführen, ohne die alte Stellung zu verändern. Nur hier (und beim Nachspielen auf eigenen Kopien) wird engine.mach
// gerufen.
import * as engine from '../engine/index.js';
import type { Seite, Stellung, Zug } from './typen.ts';

const mitKopie = (g: Stellung, f: (h: Stellung) => void): Stellung => {
  const h = engine.kopie(g);
  f(h);
  return h;
};

export const nachZug = (g: Stellung, m: Zug): Stellung => mitKopie(g, (h) => engine.mach(h, m));

export const aufgegeben = (g: Stellung, p: Seite): Stellung =>
  mitKopie(g, (h) => engine.gibAuf(h, p));

export const remisVereinbart = (g: Stellung): Stellung => mitKopie(g, engine.einigeRemis);

// Nimmt Aufgabe oder Einigung zurück
export function ohneAufgabe(g: Stellung): Stellung {
  const { auf: _auf, ...h } = engine.kopie(g);
  return h;
}
