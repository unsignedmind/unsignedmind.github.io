// Die Erfolge. Die Mindest-Elo verhindert, dass man sich alle beim schwächsten Bot holt.
import { botMax } from './botelo.js';

const BRETTER = [5, 6, 7];
export const MODUS_IDS = ['klassisch', 'zufall', 'armee', 'blind', 'sonder'];
export const REISE_AB = 800;

// Je Gruppe [Deutsch, Englisch]
export const GRUPPEN = [
  ['Über den Rand', 'Over the edge'],
  ['Besondere Siege', 'Special wins'],
  ['Auf lange Sicht', 'In the long run'],
];

// gruppe   Platz in GRUPPEN
// wenn     Bedingung an eine Partie: m aus engine.merkmale, dazu {sieg, art, n, elo des Gegners, gewertet, eigene Elo davor,
//          online, vorzeitig}. Online geben Menschen auf, Bots nie: Was sonst ein Sieg im ersten Zug brächte, verlangt !vorzeitig.
// ab       Mindest-Elo des Gegners, fehlt sie, zählt jeder
// stufen   statt ab: je Brettgröße die Mindest-Elo für Bronze, Silber und Gold
// dauer    statt einer Partie zählt ein Wert, der von selbst wächst: Ziele für Bronze, Silber und Gold oder nur eins, {z} im Text
export const ERFOLGE = [
  {
    id: 'grenzgaenger',
    gruppe: 0,
    de: ['Grenzgänger', 'Schlage zum ersten Mal über den Rand'],
    en: ['Edge runner', 'Capture over the edge for the first time'],
    wenn: (p) => p.rand > 0,
  },
  {
    id: 'ecke',
    gruppe: 0,
    de: ['Um die Ecke', 'Schlage über zwei Ränder zugleich'],
    en: ['Around the corner', 'Capture over two edges at once'],
    wenn: (p) => p.ecke,
  },
  {
    id: 'hintertuer',
    gruppe: 0,
    de: ['Hintertür', 'Schlage mit dem Springer über den Rand'],
    en: ['Back door', 'Capture over the edge with a knight'],
    wenn: (p) => p.springer,
  },
  {
    id: 'portal',
    gruppe: 0,
    de: ['Durchs Portal', 'Schlage durch ein Portal'],
    en: ['Through the portal', 'Capture through a portal'],
    wenn: (p) => p.portal,
  },
  {
    id: 'grenzenlos',
    gruppe: 0,
    de: ['Grenzenlos', 'Drei Schläge über den Rand in einer gewonnenen Partie'],
    en: ['Boundless', 'Three captures over the edge in a game you win'],
    ab: 800,
    wenn: (p) => p.sieg && p.rand >= 3,
  },
  {
    id: 'blitzsieg',
    gruppe: 1,
    de: ['Blitzsieg', 'Gewinne auf 5\u00a0×\u00a05 in höchstens 6 Zügen'],
    en: ['Lightning win', 'Win on 5\u00a0×\u00a05 in 6 moves or fewer'],
    ab: 1000,
    wenn: (p) => p.sieg && !p.vorzeitig && p.n === 5 && p.zuege <= 6,
  },
  {
    id: 'bauernarmee',
    gruppe: 1,
    de: ['Bauernarmee', 'Gewinne im Armee-Modus nur mit gekauften Bauern'],
    en: ['Pawn army', 'Win in Army mode having bought only pawns'],
    // Gemessen mit Bots als Spieler, nur die Grenze 1400 ist geschätzt
    stufen: { 5: [800, 1000, 1200], 6: [1000, 1200, 1400], 7: [1200, 1400, 1600] },
    wenn: (p) => p.sieg && !p.vorzeitig && p.art === 'armee' && p.nurBauern,
  },
  {
    id: 'reserve',
    gruppe: 1,
    de: ['Letzte Reserve', 'Gewinne mit nur noch zwei Figuren'],
    en: ['Last reserves', 'Win with only two pieces left'],
    ab: 1000,
    wenn: (p) => p.sieg && p.figuren === 2,
  },
  {
    id: 'bauernaufstand',
    gruppe: 1,
    de: ['Bauernaufstand', 'Gewinne in Klassisch und ziehe nur Bauern und die Damen daraus'],
    en: ['Pawn uprising', 'Win in Classic moving only pawns and the queens they become'],
    stufen: { 5: [800, 1000, 1200], 6: [800, 1200, 1600], 7: [800, 1200, 1600] },
    wenn: (p) => p.sieg && !p.vorzeitig && p.art === 'klassisch' && p.bauernzuege,
  },
  {
    id: 'comeback',
    gruppe: 1,
    de: ['Comeback', 'Gewinne, obwohl du zwei Figuren hinten lagst'],
    en: ['Comeback', 'Win after being two pieces down'],
    ab: 1000,
    wenn: (p) => p.sieg && p.rueckstand >= 2,
  },
  {
    id: 'kroenung',
    gruppe: 1,
    de: ['Doppelte Krönung', 'Zwei Bauern werden in einer gewonnenen Partie zur Dame'],
    en: ['Double coronation', 'Turn two pawns into queens in a game you win'],
    ab: 1000,
    wenn: (p) => p.sieg && p.damen >= 2,
  },
  {
    id: 'unberuehrt',
    gruppe: 1,
    de: ['Unberührt', 'Gewinne, ohne eine Figur zu verlieren'],
    en: ['Untouched', 'Win without losing a piece'],
    wenn: (p) => p.sieg && !p.vorzeitig && !p.verluste,
  },
  {
    id: 'weltreise',
    gruppe: 2,
    de: ['Weltreise', 'Gewinne in jedem Modus auf jedem Brett'],
    en: ['World tour', 'Win in every mode on every board'],
    dauer: [MODUS_IDS.length * BRETTER.length],
  },
  {
    id: 'riesentoeter',
    gruppe: 2,
    de: ['Riesentöter', 'Besiege gewertet einen Gegner, der 400 Elo über dir steht'],
    en: ['Giant slayer', 'Beat an opponent 400 Elo above you in a rated game'],
    wenn: (p) => p.sieg && p.gewertet && p.eigene !== undefined && p.elo >= p.eigene + 400,
  },
  {
    id: 'gipfel',
    gruppe: 2,
    de: ['Gipfel', 'Besiege den stärksten Bot eines Modus'],
    en: ['Summit', 'Beat the strongest bot of a mode'],
    wenn: (p) => p.sieg && !p.online && p.elo >= Math.max(...BRETTER.map((n) => botMax(p.art, n))),
  },
  {
    id: 'dranbleiber',
    gruppe: 2,
    de: ['Dranbleiber', 'Löse {z} Tage in Folge ein Tagesrätsel'],
    en: ['Streak keeper', 'Solve a daily puzzle {z} days in a row'],
    dauer: [7, 30, 100],
  },
  {
    id: 'blick',
    gruppe: 2,
    de: ['Scharfer Blick', '{z} richtige Antworten in Folge im Blicktraining'],
    en: ['Sharp eye', '{z} correct answers in a row in edge training'],
    dauer: [10, 20, 40],
  },
];

export const erfolg = (id) => ERFOLGE.find((e) => e.id === id);

// Gibt es Bronze, Silber und Gold?
export const hatStufen = (e) => !!e.stufen || e.dauer?.length > 1;
export const hoechste = (e) => (hatStufen(e) ? 3 : 1);

// Mindest-Elo der Stufe 1 bis 3, 0 wenn jeder Gegner zählt
const grenze = (e, stufe, n) => e.stufen?.[n][stufe - 1] ?? e.ab ?? 0;

// Erreichte Stufe für einen Wert, der von selbst wächst
export const dauerStufe = (e, wert) => e.dauer.filter((ziel) => wert >= ziel).length;

// Was eine Partie p bringt: je erfüllte Bedingung {id, stufe}. Bei Stufe 0 war der Gegner zu schwach, ab nennt die Grenze.
// Partien aus der Zeit vor der Elo haben keine, dort zählt nur, was keine Grenze hat.
export const auswerten = (p) =>
  ERFOLGE.filter((e) => e.wenn?.(p)).map((e) => {
    let stufe = 0;
    while (stufe < hoechste(e) && (p.elo ?? 0) >= grenze(e, stufe + 1, p.n)) stufe++;
    return stufe ? { id: e.id, stufe } : { id: e.id, stufe, ab: grenze(e, 1, p.n) };
  });

// Brett für die Weltreise, null wenn die Partie dafür nicht zählt
export const reiseziel = (p) => (p.sieg && p.elo >= REISE_AB ? `${p.art}-${p.n}` : null);
