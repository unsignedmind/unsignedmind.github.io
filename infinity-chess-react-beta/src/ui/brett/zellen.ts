// Was jedes Feld des Bretts zeigt, als reine Funktion. Brett.tsx macht daraus Elemente.
import * as engine from '../../engine/index.js';
import { feldname } from '../../i18n/feldnamen.ts';
import { L, NAME } from '../../i18n/sprache.ts';
import type { Seite, Stellung } from '../../state/typen.ts';

type Felder = ReadonlySet<number>;

// Coach beim Aufstellen: Brett mit der Figur darauf und alle Felder, die sie von dort angreift, erreicht oder deckt
export interface Vorschau {
  readonly g: Stellung;
  readonly feld: number;
  readonly schlag: Felder;
  readonly zug: Felder;
  readonly deckt: Felder;
}
export interface Marken {
  readonly ziel?: Felder;
  readonly droht?: Felder; // bedrohte eigene Figuren
  readonly versteckt?: Seite | null; // Figuren dieser Seite nicht zeigen
  readonly blick?: number | null; // betrachtete gegnerische Figur
  readonly wahl?: number | null; // gewählte eigene Figur
  readonly probe?: Vorschau | null;
  readonly rat?: { readonly from: number; readonly to: number };
  readonly statt?: readonly number[] | null; // Vergleichszug
  readonly letzt?: { readonly from: number; readonly to: number } | null;
}
export interface Zellbild {
  readonly r: number; // Zeile, außerhalb des Bretts negativ oder ab n
  readonly c: number;
  readonly s: number; // Feld, am Rand das gegenüberliegende
  readonly rand: boolean;
  readonly klasse: string;
  readonly figur: number; // dunkel negativ, 0 leer
  readonly name: string; // für Screenreader, am Rand leer
}

const WEIT = 3; // so viele Felder jenseits des Randes zeigt die Übersicht
const KEINE: Felder = new Set();

// Zahl der Randreihen je Seite
export const randreihen = (weit: boolean): number => (weit ? WEIT : 1);

// So stark vergrößert zeigt die Übersicht denselben Ausschnitt wie die Nahansicht mit ihren halben Randfeldern
export const nahFaktor = (n: number): number => (n + 2 * WEIT) / (n + 1);

interface Reichweite {
  schlag: Felder;
  zug: Felder;
  deckt?: Felder;
}

// Felder einer gegnerischen Figur: schlag = dort kann sie schlagen, zug = nur ziehen (Bauer geradeaus)
function gegnerfelder(g: Stellung, s: number | null): Reichweite {
  const schlag = new Set<number>();
  const zug = new Set<number>();
  if (s !== null) {
    engine.ziele(g, s, (z) => {
      if (z !== s) schlag.add(z);
    }); // auch eigene Figuren: dort könnte sie zurückschlagen
    if (g.b[s] === -1) {
      const v = engine.vor(g, s);
      if (v >= 0 && !g.b[v]) zug.add(v);
    }
  }
  return { schlag, zug };
}

const wenn = (x: unknown, klasse: string): string => (x ? ' ' + klasse : '');

// Farbe, Loch, Portal und Lage am Rand
function grundklasse({ n, l, p }: Stellung['f'], r: number, c: number, s: number, weit: boolean) {
  const rand = r < 0 || r >= n || c < 0 || c >= n;
  const lage = weit
    ? ' g ganz'
    : ' g' + (r < 0 ? ' o' : r >= n ? ' u' : '') + (c < 0 ? ' l' : c >= n ? ' r' : '');
  return (
    'f' +
    wenn((Math.trunc(s / n) + (s % n)) % 2, 'd') +
    (l.includes(s) ? ' loch' : p.includes(s) ? ' portal' : '') +
    (rand ? lage : '')
  );
}

// Alle Felder samt Rand, zeilenweise von oben
export function zellen(g: Stellung, marken: Marken, weit: boolean): Zellbild[] {
  const { n, l: loecher, p: portale } = g.f;
  const { ziel = KEINE, droht = KEINE, probe = null, letzt, rat, statt } = marken;
  const blick = marken.blick ?? null;
  const wahl = marken.wahl ?? null;
  const gegner: Reichweite = probe ?? gegnerfelder(g, blick);
  // In der Übersicht zeigt der Bereich außen nur den direkten Weg der betrachteten Figur, sonst stünde jede Markierung
  // mehrfach da
  const von = probe ? probe.feld : (blick ?? wahl);
  const weg = new Set(weit && von !== null ? engine.wege(g, von).map((w) => w.join()) : []);

  const klasseAussen = (r: number, c: number, s: number, x: number) => {
    if (!weg.has(`${r},${c}`)) return '';
    const reich =
      gegner.schlag.has(s) ||
      gegner.deckt?.has(s) ||
      (portale.includes(s) && (probe || blick !== null));
    return (
      (ziel.has(s)
        ? ' ziel' + wenn(x, 'voll')
        : gegner.zug.has(s)
          ? ' gzug'
          : wenn(reich, 'reich')) + wenn(probe && gegner.schlag.has(s) && x, 'trifft')
    );
  };

  const klasseInnen = (s: number, x: number, rand: boolean) =>
    wenn(letzt && (letzt.to === s || letzt.from === s), 'letzt') +
    wenn(!rand && rat?.from === s, 'rat') +
    wenn(!rand && rat?.to === s, 'rat nach') +
    wenn(!rand && statt?.includes(s), 'statt') +
    wenn(wahl === s, 'wahl') +
    wenn(ziel.has(s), 'ziel' + wenn(x, 'voll')) +
    (blick === s
      ? ' blick'
      : gegner.schlag.has(s)
        ? ' reich'
        : gegner.zug.has(s)
          ? ' gzug'
          : wenn(gegner.deckt?.has(s), 'reich')) +
    wenn(probe && gegner.schlag.has(s) && x, 'trifft') +
    wenn(probe?.feld === s, 'probe') +
    wenn(droht.has(s) && !rand, 'droht');

  const name = (s: number, x: number) =>
    feldname(n, s) +
    ', ' +
    (loecher.includes(s)
      ? L('Loch', 'hole')
      : (portale.includes(s) ? 'Portal, ' : '') +
        (x
          ? NAME[Math.abs(x)] + (x < 0 ? L(' dunkel', ' dark') : L(' hell', ' light'))
          : L('leer', 'empty'))) +
    (ziel.has(s) ? L(', mögliches Ziel', ', possible target') : '') +
    (droht.has(s) ? L(', bedroht', ', threatened') : '') +
    (gegner.schlag.has(s) || gegner.zug.has(s)
      ? probe
        ? L(', für deine Figur erreichbar', ', within reach of your piece')
        : L(', für die gegnerische Figur erreichbar', ", within reach of the opponent's piece")
      : gegner.deckt?.has(s)
        ? L(', gedeckt', ', protected')
        : '') +
    (probe?.feld === s
      ? L(', Vorschau, nochmal tippen zum Setzen', ', preview, tap again to place')
      : '');

  const u = randreihen(weit);
  const liste: Zellbild[] = [];
  for (let r = -u; r < n + u; r++)
    for (let c = -u; c < n + u; c++) {
      const rand = r < 0 || r >= n || c < 0 || c >= n;
      const s = ((r + n) % n) * n + ((c + n) % n);
      const steht = g.b[s];
      const figur = steht && marken.versteckt === (steht < 0 ? 1 : 0) ? 0 : steht;
      liste.push({
        r,
        c,
        s,
        rand,
        klasse:
          grundklasse(g.f, r, c, s, weit) +
          (rand && weit ? klasseAussen(r, c, s, figur) : klasseInnen(s, figur, rand)),
        figur,
        name: rand ? '' : name(s, figur),
      });
    }
  return liste;
}
