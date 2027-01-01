// Aufgaben der Strategie-Lektionen: entpacken, auswählen und einen Zug beurteilen. Kennt die Seite nicht.
import {
  STRATEGIEAUFGABEN,
  type Halteaufgabe as GepacktesHalten,
  type Zugaufgabe as GepackterZug,
} from '../../data/strategieaufgaben.js';
import * as engine from '../../engine/index.js';
import { mische } from '../../lib/zufall.js';
import * as stellung from '../../state/stellung.ts';
import type { Stellung, Zug } from '../../state/typen.ts';

type Zugart =
  'setzen' | 'laufen' | 'umwandeln' | 'schau' | 'stark' | 'falle' | 'hinten' | 'stellen';
type Halteart = 'vorsprung' | 'remis';
export type Zugpaar = readonly [von: number, nach: number]; // von -1 setzt den Turm
// mittel: erlaubt, aber es gibt Besseres
export type Note = 'gut' | 'mittel' | 'schlecht';

// Den besten Zug finden
export interface Zugaufgabe {
  readonly art: Zugart;
  readonly g: Stellung;
  readonly gut: readonly Zugpaar[];
  readonly schlecht: ReadonlyMap<string, Zugpaar>; // schluessel(Zug) -> Antwort des Gegners
  readonly bauer?: Zugpaar; // der Zug, um den es bei „laufen“ geht
  readonly felder?: readonly number[]; // zur Wahl beim Aufstellen
  readonly hinweis?: boolean; // die Frage verrät etwas mehr
  readonly gemischt?: boolean; // aus dem Training ohne Ende
}
// Das Ende einer Partie gegen den Bot überstehen
export interface Halteaufgabe {
  readonly art: Halteart;
  readonly g: Stellung;
  readonly max: readonly [number, number]; // Figuren am Anfang
  readonly ruhe: number; // Halbzüge ohne Schlagen
}
// Welche Figur kommt als Nächstes aufs Brett?
export interface Reihenfolge {
  readonly art: 'reihenfolge';
  readonly g: Stellung;
}
export type Aufgabe = Zugaufgabe | Halteaufgabe | Reihenfolge;

const N = 5;
const A = 97; // Feld 0 heißt a, Feld 24 heißt y
const feldAus = (z: string) => z.charCodeAt(0) - A;

export const liesStellung = (b: string): Stellung =>
  engine.stellung(engine.feld(N), engine.liesFiguren(b));

export const schluessel = (zug: Zugpaar): string => zug.join('-');

// Zug in der Schreibweise der Engine
export const zugVon = (g: Stellung, von: number, nach: number): Zug => ({
  from: von,
  to: nach,
  t: von < 0 ? 4 : Math.abs(g.b[von]),
});

type Gepackt = GepackterZug | GepacktesHalten;
const istHalten = (x: Gepackt): x is GepacktesHalten => typeof x[2] === 'number';

function entpackeZug(art: Zugart, [b, gut, schlecht, bauer]: GepackterZug): Zugaufgabe {
  // Beim Aufstellen fehlt das Feld, von dem die Figur kommt
  const lies = (x: string) => {
    const l = [...x].map(feldAus);
    return art === 'setzen' ? [-1, ...l] : l;
  };
  const paar = (x: string): Zugpaar => {
    const [von, nach] = lies(x);
    return [von, nach];
  };
  return {
    art,
    g: liesStellung(b),
    bauer: bauer ? paar(bauer) : undefined,
    gut: gut.split(' ').map(paar),
    schlecht: new Map(
      schlecht.split(' ').map((x) => {
        const [von, nach, ...antwort] = lies(x);
        return [schluessel([von, nach]), [antwort[0], antwort[1]]];
      }),
    ),
  };
}

// Aus [Stellung, gute Züge, schlechte Züge mit Antwort] oder [Stellung, max, ruhe] wird eine Aufgabe
export function entpacke(art: Zugart, x: Gepackt): Zugaufgabe;
export function entpacke(art: Halteart, x: Gepackt): Halteaufgabe;
export function entpacke(art: Zugart | Halteart, x: Gepackt): Aufgabe {
  if (art === 'vorsprung' || art === 'remis') {
    if (!istHalten(x)) throw new TypeError(art);
    return { art, g: liesStellung(x[0]), max: x[1], ruhe: x[2] };
  }
  if (istHalten(x)) throw new TypeError(art);
  return entpackeZug(art, x);
}

const istErlaubt = (a: Zugaufgabe, von: number, nach: number) =>
  von < 0 ? !a.g.b[nach] : engine.zuege(a.g).some((m) => m.from === von && m.to === nach);

// null, wenn die Figur so gar nicht zieht
export function beurteile(a: Zugaufgabe, von: number, nach: number): Note | null {
  if (!istErlaubt(a, von, nach)) return null;
  if (a.gut.some(([v, z]) => v === von && z === nach)) return 'gut';
  return a.schlecht.has(schluessel([von, nach])) ? 'schlecht' : 'mittel';
}

// Der beste Zug, der das Feld trifft. Gefragt ist manchmal nur, welche Figur man schlägt, nicht womit.
export function schlagAuf(a: Zugaufgabe, nach: number): Zugpaar | null {
  const rang = (von: number) =>
    ['gut', 'mittel', 'schlecht'].indexOf(beurteile(a, von, nach) ?? '');
  const l = engine
    .zuege(a.g)
    .filter((m) => m.to === nach && a.g.b[nach] < 0)
    .map((m) => m.from)
    .sort((x, y) => rang(x) - rang(y));
  return l.length ? [l[0], nach] : null;
}

export function nachZug({ g }: { g: Stellung }, [von, nach]: Zugpaar): Stellung {
  if (von < 0) return { ...engine.kopie(g), b: g.b.map((x, s) => (s === nach ? 4 : x)), turn: 1 };
  return stellung.nachZug(g, zugVon(g, von, nach));
}

export const wegVon = (g: Stellung, von: number, nach: number): engine.Schritt => {
  const weg = engine.weglauf(g, zugVon(g, von, nach));
  return weg ? [weg[0], weg[1]] : [0, 0]; // null nur bei Portalen, die es hier nicht gibt
};

export const fuehrtUeberRand = (g: Stellung, von: number, nach: number): boolean =>
  engine.raender(N, von, wegVon(g, von, nach)).length > 0;

// Eins der guten Felder für den Turm und zwei schlechte. Auf einem davon wird er selbst geschlagen.
function dreiFelder(a: Zugaufgabe): number[] {
  const schlecht = mische([...a.schlecht]).map(([k, antwort]) => ({
    s: Number(k.split('-').at(-1)),
    ziel: antwort[1],
  }));
  const geschlagen = schlecht.find(({ s, ziel }) => s === ziel);
  const anderes =
    schlecht.find(({ s, ziel }) => s !== ziel) ?? schlecht.find((x) => x !== geschlagen);
  return [mische([...a.gut])[0][1], geschlagen?.s, anderes?.s]
    .filter((s) => s !== undefined)
    .sort((x, y) => x - y);
}

function hole(art: Zugart, zahl: number, passt: (a: Zugaufgabe) => boolean = () => true) {
  const l = mische(STRATEGIEAUFGABEN[art].map((x) => entpacke(art, x)).filter(passt));
  return l
    .slice(0, zahl)
    .map((a): Zugaufgabe => (art === 'setzen' ? { ...a, felder: dreiFelder(a) } : a));
}
const holeHalten = (art: Halteart): Aufgabe[] => [
  mische(STRATEGIEAUFGABEN[art].map((x) => entpacke(art, x)))[0],
];

const falscheFiguren = (a: Zugaufgabe) =>
  new Set(
    engine
      .zuege(a.g)
      .filter((m) => a.g.b[m.to] && m.to !== a.gut[0][1])
      .map((m) => m.to),
  ).size;
const leicht = (a: Zugaufgabe) => falscheFiguren(a) < 2;
const schwer = (a: Zugaufgabe) => falscheFiguren(a) > 1;

// Die ersten beiden Aufgaben verraten etwas mehr
const mitHinweis = (art: Zugart) => hole(art, 4).map((a, i) => ({ ...a, hinweis: i < 2 }));

// Vor dem Aufstellen der dritten Figur, der Gegner hat schon zwei gesetzt
const ANFANG = '6P5n4P3r4';

// Je Lektion vier Aufgaben, die schwerste zuletzt
export const AUSWAHL: Readonly<Record<string, () => Aufgabe[]>> = {
  setzen: () => [{ art: 'reihenfolge', g: liesStellung(ANFANG) }, ...hole('setzen', 3)],
  laufen: () => {
    const [erste, ...rest] = [...hole('umwandeln', 2), ...hole('laufen', 2)];
    return [erste, ...mische(rest)];
  },
  schau: () => [...hole('schau', 2, leicht), ...hole('schau', 2, schwer)],
  stark: () => [...hole('stark', 1, leicht), ...hole('stark', 2, schwer), ...hole('falle', 1)],
  hinten: () => mitHinweis('hinten'),
  stellen: () => mitHinweis('stellen'),
  halten: () => holeHalten('vorsprung'),
  remis: () => holeHalten('remis'),
};

// Nach einer falschen Antwort bei nur zwei Möglichkeiten kommt noch so eine Aufgabe, aber keine schon gestellte
export const ersatz = (art: Zugart, bisher: readonly Aufgabe[]): Zugaufgabe[] =>
  hole(art, 1, (a) => !bisher.some((x) => String(x.g.b) === String(a.g.b)));

// Endloses Training. Die Arten wechseln sich ab, keine Aufgabe kommt zweimal, bevor alle dran waren.
const GEMISCHT: readonly Zugart[] = [
  'schau',
  'stark',
  'falle',
  'hinten',
  'stellen',
  'umwandeln',
  'setzen',
];
const stapel = new Map<Zugart, Zugaufgabe[]>();
export function gemischt(vorige?: Aufgabe['art']): Zugaufgabe {
  const art = mische(GEMISCHT.filter((x) => x !== vorige))[0];
  const rest = stapel.get(art)?.length ? stapel.get(art)! : hole(art, Infinity);
  const a = rest.at(-1)!;
  stapel.set(art, rest.slice(0, -1));
  return { ...a, gemischt: true };
}
