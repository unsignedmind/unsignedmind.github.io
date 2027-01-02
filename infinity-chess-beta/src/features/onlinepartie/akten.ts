// Je laufender Partie eine Akte: was vom Server kam und was noch hin muss. Daraus entsteht, was onlineLager zeigt.
import * as engine from '../../engine/index.js';
import type { PartieDienst } from '../../online/vertrag.ts';
import { geraet } from '../../stand/geraet.ts';
import { naechsteNr, wuerfleKonfetti } from '../../state/bewegung.ts';
import {
  onlineLager,
  type Gegner,
  type Netzpartie,
  type Onlinepartie,
} from '../../state/online.ts';
import { routeLager } from '../../state/route.ts';
import type { Partie, Stellung } from '../../state/typen.ts';
import { spiele, spieleEnde, spieleZug } from '../../ui/ton.ts';
import type { Aufbauten } from './aufbau.ts';
import { baue } from './bau.ts';
import { onlinetischLager } from './tisch.ts';

export interface Akte {
  readonly pid: string;
  netz: Netzpartie | null;
  weg: boolean; // gibt es auf dem Server nicht mehr
  gegner: Gegner | null;
  aufbau: Aufbauten;
  entwurf: Stellung | null; // blind: eigene Aufstellung, solange sie entsteht
  lohn: Pick<Partie, 'kronen' | 'erfolge' | 'pid'> | null; // nach dem Ende, einmal je Start der App
  abgelegt: boolean;
  readonly laeuft: Set<string>; // was gerade zum Server unterwegs ist
  readonly pause: Map<string, { readonly mal: number; readonly bis: number }>; // nach Fehlern
  ab(): void;
}

export interface Sitzung {
  readonly uid: string;
  readonly d: PartieDienst;
  readonly akten: Map<string, Akte>;
}
let sitzung: Sitzung | null = null;
export const dieSitzung = (): Sitzung | null => sitzung;
export const setzeSitzung = (s: Sitzung | null): void => void (sitzung = s);

export const neueAkte = (pid: string): Akte => ({
  pid,
  netz: null,
  weg: false,
  gegner: null,
  aufbau: [null, null],
  entwurf: null,
  lohn: null,
  abgelegt: false,
  laeuft: new Set(),
  pause: new Map(),
  ab: () => {},
});

// ---- Was auf dem Gerät auf seine Bestätigung wartet

const meins = <T extends { uid: string }>(x: T | undefined): T | null =>
  x && x.uid === sitzung?.uid ? x : null;
export const offenerZug = (pid: string) => meins(geraet.lies().zuege[pid]);
export const offenerAufbau = (pid: string) => meins(geraet.lies().aufbau[pid]);

function ohne<T>(alle: Readonly<Record<string, T>>, pid: string): Readonly<Record<string, T>> {
  const { [pid]: _, ...rest } = alle;
  return rest;
}
// Nur diesen Zug: Ein anderer Tab kann inzwischen den nächsten aufgehoben haben
export const vergissZug = (pid: string, { n, zug }: { n: number; zug: string }): void =>
  void geraet.aendere((alt) => {
    const da = alt.zuege[pid];
    return da?.n === n && da.zug === zug ? { ...alt, zuege: ohne(alt.zuege, pid) } : alt;
  });
export const vergissAufbau = (pid: string): void =>
  void geraet.aendere((alt) =>
    pid in alt.aufbau ? { ...alt, aufbau: ohne(alt.aufbau, pid) } : alt,
  );

export const setztRest = (pid: string): boolean => geraet.lies().rest.includes(pid);
export const merkeRest = (pid: string, an: boolean): void =>
  void geraet.aendere((alt) =>
    alt.rest.includes(pid) === an
      ? alt
      : { ...alt, rest: an ? [...alt.rest, pid] : alt.rest.filter((x) => x !== pid) },
  );

// ---- Anzeige

export const istOffen = (pid: string): boolean => onlineLager.lies().offen === pid;
// Steht das Brett dieser Partie gerade auf dem Bildschirm?
export const istZuSehen = (pid: string): boolean =>
  istOffen(pid) && routeLager.lies().route === 'onlinepartie';

export const hatGewonnen = ({ netz, ich }: Onlinepartie): boolean => netz.ergebnis?.sieger === ich;

// Ton, Animation und Konfetti, wenn sich auf dem Brett etwas tut
function zeigeAenderung(vor: Onlinepartie | undefined, p: Onlinepartie): void {
  if (!vor) return;
  const alt = vor.partie?.hist.length ?? 0;
  const neu = p.partie?.hist.length ?? 0;
  const einZug = !!vor.partie && !!p.partie && neu === alt + 1;
  if (neu !== alt || !vor.partie !== !p.partie) {
    const m = einZug ? p.partie.letzt : null;
    const davor = p.partie?.hist.at(-1)?.g;
    const zeigt = m && davor ? { g: davor, m } : null;
    onlinetischLager.setze({
      auswahl: null,
      bewegung: zeigt && {
        nr: naechsteNr(),
        to: zeigt.m.to,
        d: zeigt.m.from >= 0 ? engine.weglauf(zeigt.g, zeigt.m) : null,
      },
    });
    if (zeigt) spieleZug(zeigt.g, zeigt.m);
    else if (neu > alt) spiele('setzen'); // einer für alles, was inzwischen geschah
  }
  const e = p.netz.ergebnis;
  if (!e || vor.phase === 'ende') return;
  const gewonnen = hatGewonnen(p);
  onlinetischLager.setze({ endeZu: false, konfetti: gewonnen ? wuerfleKonfetti() : [] });
  if (e.grund !== 'abbruch' && e.grund !== 'strittig')
    spieleEnde({ sieger: e.sieger < 0 ? -1 : gewonnen ? 0 : 1 }, true, einZug);
}

// Rechnet die Partie neu aus. Aufrufen, sobald sich an der Akte oder am Aufgehobenen etwas ändert.
export function zeichneNeu(a: Akte): void {
  const { netz, pid } = a;
  if (!sitzung || sitzung.akten.get(pid) !== a || !netz) return;
  const { uid, d } = sitzung;
  const wartend = offenerAufbau(pid);
  const ich = netz.kopf.von === uid ? 0 : 1;
  const eigenes = a.aufbau[ich] ?? wartend?.v ?? null;
  const p = baue({
    pid,
    uid,
    netz,
    gegner: a.gegner,
    aufbau: ich ? [a.aufbau[0], eigenes] : [eigenes, a.aufbau[1]],
    entwurf: a.entwurf,
    eingereicht: !!wartend,
    zug: offenerZug(pid),
    jetzt: d.serverzeit(),
  });
  const fertig = p.partie && a.lohn ? { ...p, partie: { ...p.partie, ...a.lohn } } : p;
  const vor = onlineLager.lies().laufend[pid];
  if (istZuSehen(pid)) zeigeAenderung(vor, fertig);
  onlineLager.setze(({ laufend }) => ({ laufend: { ...laufend, [pid]: fertig } }));
}

// Hört auf, die Partie zu beobachten
export function schliesseAkte(pid: string): void {
  sitzung?.akten.get(pid)?.ab();
  sitzung?.akten.delete(pid);
  onlineLager.setze(({ laufend }) => (pid in laufend ? { laufend: ohne(laufend, pid) } : {}));
}
