// Die Partie und die Vorlieben, die über sie hinaus gelten. Im Speicher liegen beide zusammen unter einem Schlüssel.
import * as engine from '../engine/index.js';
import { baueLager } from './lager.ts';
import { schreibe, SCHLUESSEL } from './speicher.ts';
import type { Partie, Vorlieben } from './typen.ts';

export const anfangspartie = (): Partie => ({
  g: engine.neu({}),
  o: {
    sp: 1,
    art: 'klassisch',
    n: 5,
    elo: 800,
    gewertet: false,
    start: 0,
    zeit: 0,
    hilfe: false,
  },
  hist: [],
  letzt: null,
  weg: [[], []],
});
export const anfangsvorlieben = (): Vorlieben => ({ warn: true, armeen: {} });

export const partieLager = baueLager(() => ({ partie: anfangspartie() }));
export const vorliebenLager = baueLager(() => ({ v: anfangsvorlieben() }));

export const setzePartie = (aenderung: Partial<Partie>): void =>
  partieLager.setze(({ partie }) => ({ partie: { ...partie, ...aenderung } }));

export const setzeVorlieben = (aenderung: Partial<Vorlieben>): void =>
  vorliebenLager.setze(({ v }) => ({ v: { ...v, ...aenderung } }));

// Ausdrücklich aufrufen, wo etwas zu behalten ist, nicht bei jeder Änderung
export function sichern(): void {
  schreibe(SCHLUESSEL.partie, { ...vorliebenLager.lies().v, ...partieLager.lies().partie });
}

// Rausgezoomt? Partie und Tagesrätsel merken sich das getrennt.
export function setzeZoom(feld: 'zoom' | 'rzoom', an: boolean): void {
  setzeVorlieben({ [feld]: an });
  sichern();
}
