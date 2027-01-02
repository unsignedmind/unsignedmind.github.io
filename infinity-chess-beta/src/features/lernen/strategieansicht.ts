// Was eine Strategie-Aufgabe zeigt, aus ihrem Stand berechnet: Markierungen, Pfeile und Texte
import * as engine from '../../engine/index.js';
import type { Strategieseite } from '../../data/strategielektionen.js';
import { L } from '../../i18n/sprache.ts';
import type { Stellung } from '../../state/typen.ts';
import type { Lernmarken, Lernpfeil } from './lernbrett.ts';
import type { Zugstand } from './strategie.ts';
import {
  nachZug,
  schluessel,
  wegVon,
  zugVon,
  type Note,
  type Zugaufgabe,
  type Zugpaar,
} from './strategieaufgabe.ts';
import {
  frageText,
  mittelText,
  regelName,
  richtigText,
  schlechtText,
  unerreichbarText,
  wartenText,
} from './strategietext.ts';
import type { Textpaar } from './text.ts';

const RAND = 1; // ein Feld der Umgebung ist immer zu sehen

const pfeil = (g: Stellung, [von, nach]: Zugpaar, art: Lernpfeil['art']): Lernpfeil => ({
  von,
  nach,
  art,
  weg: wegVon(g, von, nach),
  springer: zugVon(g, von, nach).t === 2,
});

// Der Zug und, wenn es eine gibt, die Antwort des Gegners
const pfeile = (
  g: Stellung,
  zug: Zugpaar,
  art: Lernpfeil['art'],
  antwort?: Zugpaar,
): Lernpfeil[] => [
  ...(zug[0] < 0 ? [] : [pfeil(g, zug, art)]),
  ...(antwort ? [pfeil(nachZug({ g }, zug), antwort, 'gegner')] : []),
];

export function zugansicht(a: Zugstand): { g: Stellung; marken: Lernmarken } {
  const { aufgabe, antwort, geloest } = a;
  const { art, g, felder } = aufgabe;
  const grund = { weit: a.weit, rand: RAND, felder: geloest ? null : felder, wahl: a.wahl };
  if (!antwort) return { g, marken: grund };
  if (antwort.note === 'nie') return { g, marken: { ...grund, falsch: antwort.nach } };
  const { note, zug } = antwort;
  // Der Turm steht nach der Antwort auf dem gewählten Feld
  const turm = art === 'setzen' && { g: nachZug(aufgabe, zug), wahl: zug[1] };
  const folge = aufgabe.schlecht.get(schluessel(zug));
  return {
    g: turm ? turm.g : g,
    marken: {
      ...grund,
      wahl: turm ? turm.wahl : a.wahl,
      bedroht: art === 'stellen' && note === 'gut' ? engine.gabel(g, zugVon(g, ...zug)) : undefined,
      falsch: note === 'mittel' ? zug[1] : null,
      pfeile: note === 'mittel' ? [] : pfeile(g, zug, folge ? 'rot' : '', folge),
    },
  };
}

export const spielmarken = (
  s: { wahl: number | null; zeig: number | null; falsch: number | null; letzter: Lernpfeil | null },
  weit: boolean,
): Lernmarken => ({
  weit,
  rand: RAND,
  wahl: s.wahl,
  zeig: s.zeig,
  falsch: s.falsch,
  pfeile: s.letzter ? [s.letzter] : [],
});

export function seitenmarken(s: Strategieseite, g: Stellung): Lernmarken {
  const { gut = [], schlecht = [] } = s;
  return {
    rand: s.rand ?? RAND,
    wahl: s.wahl,
    bedroht: s.gabel ? engine.gabel(g, zugVon(g, ...gut[0])) : undefined,
    pfeile: [
      ...gut.map((z) => pfeil(g, z, '')),
      ...schlecht.flatMap((z) => pfeile(g, z, 'rot', s.antwort)),
    ],
  };
}

function antwortText(a: Zugaufgabe, note: Note, zug: Zugpaar): Textpaar {
  if (!a.gemischt && a.art === 'laufen') return wartenText(a, zug, note === 'gut');
  if (!a.gemischt && a.art === 'umwandeln' && note === 'schlecht')
    return [L('Doch, lauf!', 'Yes, run!'), richtigText(a, zug)[1]];
  if (note === 'gut') return richtigText(a, zug);
  return note === 'schlecht' ? schlechtText(a, zug) : mittelText(a);
}

// frage, solange noch nichts beantwortet ist
export function zugtext({ aufgabe, antwort, geloest, gezeigt, fehler }: Zugstand): {
  frage: boolean;
  text: Textpaar;
} {
  if (!antwort) return { frage: true, text: frageText(aufgabe) };
  const [titel, satz] =
    antwort.note === 'nie'
      ? unerreichbarText(aufgabe, antwort.von)
      : antwortText(aufgabe, antwort.note, antwort.zug);
  const regel =
    aufgabe.gemischt && (geloest || fehler > 1)
      ? ` ${geloest ? L('Regel:', 'Rule:') : L('Tipp:', 'Hint:')} ${regelName(aufgabe.art)}.`
      : '';
  return {
    frage: false,
    text: [gezeigt ? L('So geht es', 'This is how') : titel, satz + regel],
  };
}
