import type { LobbyDienst } from '../vertrag.ts';
import { Onlinefehler } from '../fehler.ts';

// Platzhalter, siehe ONLINE.md
const fehlt = (): never => {
  throw new Onlinefehler('nicht-verfuegbar');
};

export const lobbyDienst: LobbyDienst = {
  erstelle: fehlt,
  ziehZurueck: fehlt,
  sieheEin: fehlt,
  tritBei: fehlt,
  revanche: fehlt,
  lehneRevancheAb: fehlt,
};
