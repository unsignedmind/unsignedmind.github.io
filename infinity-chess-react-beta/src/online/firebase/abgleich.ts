import type { AbgleichDienst } from '../vertrag.ts';
import { Onlinefehler } from '../fehler.ts';

// Platzhalter, siehe ONLINE.md
const fehlt = (): never => {
  throw new Onlinefehler('nicht-verfuegbar');
};

export const abgleichDienst: AbgleichDienst = {
  beobachteKonto: fehlt,
  beobachteFortschritt: fehlt,
  buche: fehlt,
  setzeAuswahl: fehlt,
  ergaenzeFortschritt: fehlt,
  ladeBotpartien: fehlt,
};
