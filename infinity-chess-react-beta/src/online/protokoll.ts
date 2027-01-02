// Was beide Apps und die Regeln der Datenbank gleich rechnen müssen. Reine Funktionen in der Sicht der Datenbank, also
// ungespiegelt. Ändert sich hier etwas oder an den Spielregeln der Engine, steigt PROTOKOLL.
import * as engine from '../engine/index.js';
import { ANFANGS_ELO, erwartung, FAKTOR, TIEFSTE_ELO } from '../lib/elo.js';
import { VERLAUF } from '../stand/rechnung.ts';
import type {
  Behauptung,
  Ergebnis,
  Kopf,
  Netzwertung,
  Siegesserie,
  Stand,
} from '../state/online.ts';
import type { Eloeintrag, Modus, Seite, Zug } from '../state/typen.ts';

export const PROTOKOLL = 1;
export const kannProtokoll = (v: number): boolean => v === PROTOKOLL;

const SEKUNDE = 1000;
const STUNDE = 60 * 60 * SEKUNDE;
const TAG = 24 * STUNDE;
export const GUELTIG = 7 * TAG; // so lange gilt eine Einladung
export const LAUFEND_HOECHSTENS = 20; // Partien je Spieler, prüft nur die App
const ZUGFRIST = TAG; // ohne Zeitlimit
const KULANZ = 60 * SEKUNDE; // mit Zeitlimit, auf die Zugzeit obendrauf
export const VORLAUF = 5 * SEKUNDE; // aufs fertige Brett schauen, vor dem ersten Zug nach dem Aufstellen
export const BOTPARTIE_ZEICHEN = 20_000; // höchstens je Partie, als JSON
export const SEITE = 20; // so viele Partien laden Listen auf einmal, nie das ganze Archiv

// ---- Code: vier Zeichen ohne I, L, O, 0 und 1
const ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE = /^[A-HJKMNP-Z2-9]{4}$/;

export const wuerfleCode = (): string =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => ZEICHEN[x % ZEICHEN.length]).join(
    '',
  );

// Getipptes oder der Wert aus dem Link, null wenn es kein Code sein kann
export function liesCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '');
  return CODE.test(code) ? code : null;
}

// ---- Benutzername. In namen/ steht er klein geschrieben.
export const NAME_MUSTER = /^[A-Za-zÄÖÜäöüß0-9_-]{3,16}$/;
export const namensschluessel = (name: string): string => name.toLowerCase();

// ---- Züge: '4@12' setzt Art 4 auf Feld 12, '12-17' zieht, '-' setzt aus
export const ZUG_MUSTER = /^([1-5]@[0-9]{1,2}|[0-9]{1,2}-[0-9]{1,2}|-)$/;

export const zugText = ({ from, to, t }: Pick<Zug, 'from' | 'to' | 't'>): string =>
  from === -2 ? '-' : from === -1 ? `${t}@${to}` : `${from}-${to}`;

// Sucht den Zug unter den erlaubten, null wenn er keiner ist
export const liesZug = (text: string, erlaubt: readonly Zug[]): Zug | null =>
  erlaubt.find((m) => zugText(m) === text) ?? null;

// ---- Figuren: je Feld ein Zeichen, Punkt leer, PNBRQ hell, pnbrq dunkel. Nicht mit engine.liesFiguren lesen: Dort sind Zahlen
// leere Felder, und eine große Zahl aus dem Netz hielte die App an.
const HELL = '.PNBRQ';
const DUNKEL = '.pnbrq';
export const figurenText = (b: readonly number[]): string =>
  b.map((x) => (x < 0 ? DUNKEL[-x] : HELL[x])).join('');

// null, wenn der Text nicht auf das Brett passt
export function liesFiguren(n: number, text: string): number[] | null {
  const b = Array.from(
    text,
    (x) => (DUNKEL.includes(x) ? -DUNKEL.indexOf(x) : HELL.indexOf(x)) || 0,
  );
  return text.length === n * n && /^[.PNBRQpnbrq]*$/.test(text) ? b : null;
}

// Zwei Portale, dann die Löcher
export const felderText = ({ l, p }: engine.Feld): string => [...p, ...l].join(',');
export function liesFelder(n: number, text: string): engine.Feld {
  const s = text.split(',').map(Number);
  return engine.feld(n, s.slice(2), s.slice(0, 2));
}

// ---- Wer ist dran
export const istVerdeckt = (art: Modus): boolean => art === 'armee' || art === 'blind';

// Stand am Anfang, in armee und blind erst nach dem Aufdecken. zahl: gekaufte Figuren je Seite, nur für armee
export function anfangsstand(
  { art, n, start }: Pick<Kopf, 'art' | 'n' | 'start'>,
  seit: number,
  zahl: readonly [number, number] = [0, 0],
): Stand {
  const satz = engine.rest(engine.SATZ[n]);
  const [h0, h1] =
    art === 'armee'
      ? zahl
      : art === 'klassisch' || art === 'sonder'
        ? [0, 1].map((p) => satz + (p === start ? 0 : engine.KOMP[art][n]))
        : [0, 0];
  const dran: Seite = h0 + h1 ? (start ? 0 : 1) : start;
  return { n: 0, dran, h0, h1, z0: 0, z1: 0, seit };
}

// Stand nach einem Zug. Aufgestellt wird abwechselnd, bis eine Seite nichts mehr hat; danach setzt die andere allein weiter.
export function standNach(s: Stand, start: Seite, seit: number): Stand {
  const p = s.dran;
  const q: Seite = p ? 0 : 1;
  const setzt = s.h0 + s.h1 > 0;
  const h = [s.h0, s.h1];
  const z = [s.z0, s.z1];
  if (setzt) h[p]--;
  z[p]++;
  const dran = !setzt ? q : !h[0] && !h[1] ? start : h[q] ? q : p;
  return { n: s.n + 1, dran, h0: h[0], h1: h[1], z0: z[0], z1: z[1], seit };
}

// ---- Fristen
const gezogen = (s: Stand, p: Seite): number => (p ? s.z1 : s.z0);

// Ab dem ersten Zug beider Seiten zählt die Partie. Vorher kann jeder ohne Wertung abbrechen, danach nur noch aufgeben.
export const zaehlt = (s: Stand | undefined): boolean => !!s && s.z0 > 0 && s.z1 > 0;

// Wann für die Seite am Zug der Zufall zieht, null ohne Uhr. Der erste eigene Zug hat keine.
// frischAufgestellt: Gerade ist die letzte Figur gesetzt worden.
export const uhrEnde = (
  { zeit }: Pick<Kopf, 'zeit'>,
  s: Stand,
  frischAufgestellt: boolean,
): number | null =>
  zeit && gezogen(s, s.dran) ? s.seit + zeit * SEKUNDE + (frischAufgestellt ? VORLAUF : 0) : null;

// Ab wann der Gegner der Seite am Zug den Sieg beanspruchen kann. Gilt nur, wenn zaehlt(s).
export const anspruchAb = ({ zeit }: Pick<Kopf, 'zeit'>, s: Stand): number =>
  s.seit + (zeit ? zeit * SEKUNDE + KULANZ : ZUGFRIST);

// Ab wann ein behauptetes Ergebnis ohne Bestätigung gilt
export const gueltigAb = ({ zeit }: Pick<Kopf, 'zeit'>, b: Behauptung): number =>
  b.am + (zeit ? 5 * 60 * SEKUNDE : 12 * STUNDE);

// ---- Wertung
// Gewertet wird je Modus und Brettgröße, Schlüssel wie brettSchluessel in stand/elo.ts, getrennt von der Elo gegen Bots

// Solange ein Spieler auf einem Brett noch nicht gespielt hat
export const ANFANGSWERTUNG: Netzwertung = {
  elo: ANFANGS_ELO,
  best: ANFANGS_ELO,
  s: 0,
  n: 0,
  r: 0,
  letzte: '',
  verlauf: { p0: ANFANGS_ELO },
};

// Was Seite 0 gewinnt und Seite 1 verliert. Anders als gegen Bots zählen die ersten Partien nicht doppelt, sonst wäre die
// Änderung nicht gegengleich.
export function eloAenderung(v0: number, v1: number, sieger: Ergebnis['sieger']): number {
  const punkte = sieger < 0 ? 0.5 : sieger ? 0 : 1;
  const d = Math.round(FAKTOR * (punkte - erwartung(v0, v1)));
  return Math.max(TIEFSTE_ELO - v0, Math.min(v1 - TIEFSTE_ELO, d)) || 0;
}

type Ausgang = 's' | 'r' | 'n';

export function wertungNach(w: Netzwertung, d: number, ausgang: Ausgang, pid: string): Netzwertung {
  const elo = w.elo + d;
  const partien = w.s + w.n + w.r + 1;
  const { [`p${partien - VERLAUF}`]: _alt, ...verlauf } = w.verlauf;
  return {
    ...w,
    [ausgang]: w[ausgang] + 1,
    elo,
    best: Math.max(w.best, elo),
    letzte: pid,
    verlauf: { ...verlauf, [`p${partien}`]: elo },
  };
}

export function serieNach(s: Siegesserie | null, ausgang: Ausgang, pid: string): Siegesserie {
  const jetzt = ausgang === 's' ? (s?.jetzt ?? 0) + 1 : 0;
  return { jetzt, beste: Math.max(s?.beste ?? 0, jetzt), letzte: pid };
}

// In die Form, die Profil und Elo-Kurve auch für die Bots benutzen
export const alsEloeintrag = ({ letzte: _, verlauf, ...w }: Netzwertung): Eloeintrag => ({
  ...w,
  verlauf: Object.entries(verlauf)
    .sort(([a], [b]) => Number(a.slice(1)) - Number(b.slice(1)))
    .map(([, elo]) => elo),
});
