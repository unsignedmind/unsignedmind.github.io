// Prüft, was der Gegner festlegt, bevor gezogen wird: Kopf der Partie, Armee und verdeckte Aufstellung. Reine Funktionen in
// Sicht der Datenbank. null oder false heißt: So lässt es die echte App nicht zu.
import { STARTS } from '../../data/startstellungen.js';
import * as engine from '../../engine/index.js';
import { figurenText, istVerdeckt, liesFelder, liesFiguren } from '../../online/protokoll.ts';
import { spiegleBrett } from '../../online/spiegel.ts';
import type { Kopf, Verdeckt } from '../../state/online.ts';
import type { Hand, Seite, Stellung } from '../../state/typen.ts';

export type Aufbauten = readonly [Verdeckt | null, Verdeckt | null];

const MODI = ['klassisch', 'zufall', 'armee', 'blind', 'sonder'];
const MINDESTENS = 3; // Figuren einer Armee, wie in features/einrichten/armee.ts

// Punkte oder Bauern für die Seite, die nicht zuerst zieht
const ausgleich = ({ art, n, start }: Kopf, p: Seite): number =>
  p === start ? 0 : (engine.KOMP[art]?.[n] ?? 0);

// Startstellungen stammen aus der Liste, Spalten dürfen verschoben und gespiegelt sein
function istZufallsstart(n: number, b: readonly number[], start: Seite): boolean {
  const hell = start ? spiegleBrett(n, b) : b; // zieht Dunkel zuerst, sind die Seiten getauscht
  const zeilen = Array.from({ length: n }, (_, z) => hell.slice(z * n, z * n + n));
  const varianten = new Set<string>();
  for (let um = 0; um < n; um++) {
    const gedreht = zeilen.map((z) => [...z.slice(um), ...z.slice(0, um)]);
    varianten.add(gedreht.join()).add(gedreht.map((z) => [...z].reverse()).join());
  }
  return STARTS[n].some((text) => varianten.has(engine.liesFiguren(text).join()));
}

// Ein Portalpaar und n-3 Löcher mit Abstand, auf dem kleinsten Brett notfalls dichter: wie engine/brett.js sie würfelt
function istSonderfeld(n: number, text: string): boolean {
  if (!/^\d{1,2}(,\d{1,2})*$/.test(text)) return false;
  const s = text.split(',').map(Number);
  if (s.length !== n - 1 || new Set(s).size !== s.length || s.some((z) => z >= n * n)) return false;
  const um = (d: number) => Math.min(Math.abs(d), n - Math.abs(d));
  const zeile = (z: number) => Math.floor(z / n);
  const weit = (a: number, b: number) =>
    Math.max(um(zeile(a) - zeile(b)), um((a % n) - (b % n))) > 1;
  const [p, q] = s;
  return (
    s.every((a, i) => s.slice(i + 1).every((b) => weit(a, b))) ||
    (n === 5 && weit(p, q) && zeile(p) !== zeile(q) && p % n !== q % n)
  );
}

export function istKopfErlaubt({ art, n, start, b, felder }: Kopf): boolean {
  if (!MODI.includes(art) || ![5, 6, 7].includes(n) || (start !== 0 && start !== 1)) return false;
  if (art === 'sonder') return typeof felder === 'string' && istSonderfeld(n, felder);
  if (art !== 'zufall') return true;
  const brett = typeof b === 'string' ? liesFiguren(n, b) : null;
  return !!brett && istZufallsstart(n, brett, start);
}

function liesArmee(kopf: Kopf, p: Seite, v: Verdeckt): Hand | null {
  if (!('h' in v)) return null;
  const { t1 = 0, t2 = 0, t3 = 0, t4 = 0, t5 = 0 } = v.h ?? {};
  const h = [0, t1, t2, t3, t4, t5];
  const zahl = engine.rest(h);
  const kosten = h.reduce((summe, x, t) => summe + x * engine.PREIS[t], 0);
  const passt =
    h.every((x) => Number.isInteger(x) && x >= 0) &&
    zahl === v.zahl &&
    zahl >= MINDESTENS &&
    zahl <= engine.MAXFIG[kopf.n] &&
    kosten <= engine.BUDGET[kopf.n] + ausgleich(kopf, p);
  return passt ? h : null;
}

function liesAufstellung(kopf: Kopf, p: Seite, v: Verdeckt): number[] | null {
  const b = 'b' in v && typeof v.b === 'string' ? liesFiguren(kopf.n, v.b) : null;
  if (!b) return null;
  const { n } = kopf;
  const felder = ((n - 1) >> 1) * n; // die eigenen Reihen, wie zone in engine/brett.js
  const eigen = (s: number) => (p ? s < felder : s >= n * n - felder);
  const hand = engine.SATZ[n].map((x, t) => x + (t === 1 ? ausgleich(kopf, p) : 0));
  const passt =
    v.zahl === engine.rest(hand) &&
    b.every((x, s) => !x || ((p ? x < 0 : x > 0) && eigen(s))) &&
    hand.every((x, t) => !t || b.filter((y) => Math.abs(y) === t).length === x);
  return passt ? b : null;
}

export const istAufbauErlaubt = (kopf: Kopf, p: Seite, v: Verdeckt): boolean =>
  !!(kopf.art === 'armee' ? liesArmee(kopf, p, v) : liesAufstellung(kopf, p, v));

// Stellung vor dem ersten Zug. 'fehlt': Das Verdeckte ist noch nicht geladen. Den Kopf vorher prüfen.
export function anfang(kopf: Kopf, [v0, v1]: Aufbauten): Stellung | 'fehlt' | null {
  const { art, n, start } = kopf;
  if (art === 'zufall')
    return engine.stellung(engine.feld(n), liesFiguren(n, kopf.b ?? '') ?? [], start);
  if (!istVerdeckt(art)) {
    const f = art === 'sonder' ? liesFelder(n, kopf.felder ?? '') : undefined;
    return engine.neu({ n, modus: art, start, f });
  }
  if (!v0 || !v1) return 'fehlt';
  if (art === 'armee') {
    const h0 = liesArmee(kopf, 0, v0);
    const h1 = liesArmee(kopf, 1, v1);
    return h0 && h1 && engine.neu({ n, modus: art, start, hand: [h0, h1] });
  }
  const b0 = liesAufstellung(kopf, 0, v0);
  const b1 = liesAufstellung(kopf, 1, v1);
  if (!b0 || !b1) return null;
  const b = b0.map((x, s) => x || b1[s]);
  return engine.stellung(engine.feld(n), b, start);
}

// Blind: das Brett mit nur einer Aufstellung, solange die andere verborgen ist
export function halbesBrett(kopf: Kopf, p: Seite, v: Verdeckt | null): Stellung {
  const g = engine.neu({ n: kopf.n, modus: 'blind', start: kopf.start });
  const b = v && liesAufstellung(kopf, p, v);
  if (!b) return { ...g, turn: p };
  const leer = engine.leereHaende();
  return { ...g, b, turn: p, hand: p ? [g.hand[0], leer[1]] : [leer[0], g.hand[1]] };
}

// ---- Eigenes einreichen

export const armeeText = (h: Hand): Verdeckt => ({
  zahl: engine.rest(h),
  h: { t1: h[1], t2: h[2], t3: h[3], t4: h[4], t5: h[5] },
});

// g: die eigene Aufstellung, wie sie auf dem Bildschirm steht
export function aufstellungText(g: Stellung, ich: Seite): Verdeckt {
  const b = ich ? spiegleBrett(g.f.n, g.b) : g.b;
  return { zahl: b.filter(Boolean).length, b: figurenText(b) };
}
