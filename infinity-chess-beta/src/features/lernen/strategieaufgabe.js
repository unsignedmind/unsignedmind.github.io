// Aufgaben der Strategie-Lektionen: entpacken, auswählen und einen Zug beurteilen. Kennt die Seite nicht.
import * as engine from '../../engine/index.js';
import { STRATEGIEAUFGABEN } from '../../data/strategieaufgaben.js';
import { mische } from '../../lib/zufall.js';

const N = 5;
const A = 97; // Feld 0 heißt a, Feld 24 heißt y
const feldAus = (z) => z.charCodeAt(0) - A;

// Zug in der Schreibweise der Engine. von -1 setzt den Turm.
export const zugVon = (g, von, nach) => ({
  from: von,
  to: nach,
  t: von < 0 ? 4 : Math.abs(g.b[von]),
});

// Aus [Stellung, gute Züge, schlechte Züge mit Antwort] wird {art, g, gut: [[von, nach]], schlecht: Map}. Beim
// Aufstellen fehlt das Feld, von dem die Figur kommt. bauer ist der Zug, um den es bei „laufen“ geht.
export function entpacke(art, [b, gut, schlecht, bauer]) {
  const g = engine.stellung(engine.feld(N), engine.liesFiguren(b));
  if (art === 'vorsprung' || art === 'remis') return { art, g, max: gut, ruhe: schlecht };
  const setzen = art === 'setzen',
    lies = (x) => {
      const l = [...x].map(feldAus);
      return setzen ? [-1, ...l] : l;
    };
  return {
    art,
    g,
    bauer: bauer && lies(bauer),
    gut: gut.split(' ').map(lies),
    schlecht: new Map(
      schlecht.split(' ').map((x) => {
        const [von, nach, ...antwort] = lies(x);
        return [`${von}-${nach}`, antwort];
      }),
    ),
  };
}

const istErlaubt = (a, von, nach) =>
  von < 0 ? !a.g.b[nach] : engine.zuege(a.g).some((m) => m.from === von && m.to === nach);

// gut, mittel (erlaubt, aber es gibt Besseres), schlecht oder null, wenn die Figur so gar nicht zieht
export function beurteile(a, von, nach) {
  if (!istErlaubt(a, von, nach)) return null;
  if (a.gut.some(([v, z]) => v === von && z === nach)) return 'gut';
  return a.schlecht.has(`${von}-${nach}`) ? 'schlecht' : 'mittel';
}

// Der beste Zug, der das Feld trifft. Gefragt ist manchmal nur, welche Figur man schlägt, nicht womit.
export function schlagAuf(a, nach) {
  const l = engine.zuege(a.g).filter((m) => m.to === nach && a.g.b[nach] < 0),
    rang = ['gut', 'mittel', 'schlecht'];
  return (
    l
      .map((m) => [m.from, nach])
      .sort((x, y) => rang.indexOf(beurteile(a, ...x)) - rang.indexOf(beurteile(a, ...y)))[0] ??
    null
  );
}

export function nachZug(a, [von, nach]) {
  const g = engine.kopie(a.g);
  if (von < 0) {
    g.b[nach] = 4;
    g.turn = 1;
  } else engine.mach(g, zugVon(g, von, nach));
  return g;
}

export const fuehrtUeberRand = (g, von, nach) =>
  engine.raender(N, von, engine.weglauf(g, zugVon(g, von, nach))).length > 0;

// Eins der guten Felder für den Turm und zwei schlechte. Auf einem davon wird er selbst geschlagen.
function dreiFelder(a) {
  const schlecht = mische([...a.schlecht]).map(([k, antwort]) => [
      +k.split('-').at(-1),
      antwort[1],
    ]),
    geschlagen = schlecht.find(([s, ziel]) => s === ziel),
    anderes = schlecht.find(([s, ziel]) => s !== ziel) ?? schlecht.find((x) => x !== geschlagen);
  return [mische([...a.gut])[0][1], geschlagen[0], anderes[0]].sort((x, y) => x - y);
}

function hole(art, zahl, passt = () => true) {
  const l = mische(STRATEGIEAUFGABEN[art].map((x) => entpacke(art, x)).filter(passt)).slice(
    0,
    zahl,
  );
  for (const a of l) if (art === 'setzen') a.felder = dreiFelder(a);
  return l;
}

const falscheFiguren = (a) =>
  new Set(
    engine
      .zuege(a.g)
      .filter((m) => a.g.b[m.to] && m.to !== a.gut[0][1])
      .map((m) => m.to),
  ).size;
const leicht = (a) => falscheFiguren(a) < 2;
const schwer = (a) => falscheFiguren(a) > 1;

// Die ersten beiden Aufgaben verraten etwas mehr
const mitHinweis = (art) => hole(art, 4).map((a, i) => ({ ...a, hinweis: i < 2 }));

// Je Lektion vier Aufgaben, die schwerste zuletzt
export const AUSWAHL = {
  setzen: () => [{ art: 'reihenfolge' }, ...hole('setzen', 3)],
  laufen: () => {
    const [erste, ...rest] = [...hole('umwandeln', 2), ...hole('laufen', 2)];
    return [erste, ...mische(rest)];
  },
  schau: () => [...hole('schau', 2, leicht), ...hole('schau', 2, schwer)],
  stark: () => [...hole('stark', 1, leicht), ...hole('stark', 2, schwer), ...hole('falle', 1)],
  hinten: () => mitHinweis('hinten'),
  stellen: () => mitHinweis('stellen'),
  halten: () => hole('vorsprung', 1),
  remis: () => hole('remis', 1),
};

// Nach einer falschen Antwort bei nur zwei Möglichkeiten kommt noch so eine Aufgabe, aber keine schon gestellte
export const ersatz = (art, bisher) =>
  hole(art, 1, (a) => !bisher.some((x) => String(x.g?.b) === String(a.g.b)));

// Endloses Training. Die Arten wechseln sich ab, keine Aufgabe kommt zweimal, bevor alle dran waren.
const GEMISCHT = ['schau', 'stark', 'falle', 'hinten', 'stellen', 'umwandeln', 'setzen'];
const stapel = {};
export function gemischt(vorige) {
  const art = mische(GEMISCHT.filter((x) => x !== vorige))[0];
  if (!stapel[art]?.length) stapel[art] = hole(art, Infinity);
  return { ...stapel[art].pop(), gemischt: true };
}
