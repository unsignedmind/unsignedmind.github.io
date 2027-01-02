import type { PartieDienst } from '../vertrag.ts';
import { Onlinefehler } from '../fehler.ts';

// Platzhalter, siehe ONLINE.md
const fehlt = (): never => {
  throw new Onlinefehler('nicht-verfuegbar');
};

export const partieDienst: PartieDienst = {
  beobachteVerbindung: fehlt,
  setzeVerbindung: fehlt,
  serverzeit: fehlt,
  beobachteLaufende: fehlt,
  beobachteAngebote: fehlt,
  beobachtePartie: fehlt,
  ladeGegner: fehlt,
  reicheEin: fehlt,
  liesVerdeckt: fehlt,
  deckeAuf: fehlt,
  ziehe: fehlt,
  bieteRemis: fehlt,
  lehneRemisAb: fehlt,
  beende: fehlt,
  legeAb: fehlt,
  ladeFertige: fehlt,
  ladePartie: fehlt,
  verlasseAlle: fehlt,
};
