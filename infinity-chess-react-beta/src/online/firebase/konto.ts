import type { KontoDienst } from '../vertrag.ts';
import { Onlinefehler } from '../fehler.ts';

// Platzhalter, siehe ONLINE.md
const fehlt = (): never => {
  throw new Onlinefehler('nicht-verfuegbar');
};

export const kontoDienst: KontoDienst = {
  beobachteNutzer: fehlt,
  registriere: fehlt,
  meldeAn: fehlt,
  meldeMitGoogleAn: fehlt,
  schickePasswortMail: fehlt,
  schickeBestaetigung: fehlt,
  ladeNutzerNeu: fehlt,
  meldeAb: fehlt,
  meldeErneutAn: fehlt,
  istNameFrei: fehlt,
  waehleName: fehlt,
  beobachteName: fehlt,
  beobachteWertung: fehlt,
  loescheKonto: fehlt,
};
