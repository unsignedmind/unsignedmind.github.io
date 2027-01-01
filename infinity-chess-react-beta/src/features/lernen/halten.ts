// Übungen „Vorsprung halten“ und „Remis retten“: das Ende einer Partie gegen den Bot. Nach den letzten Zügen ohne Schlagen
// zählt, wer weniger verloren hat. Beim Remis haben beide gleich viel verloren.
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import { nachZug } from '../../state/stellung.ts';
import type { Seite, Stellung } from '../../state/typen.ts';
import type { Lernpfeil } from './lernbrett.ts';
import type { Halteaufgabe } from './strategieaufgabe.ts';
import type { Textpaar } from './text.ts';

const STAERKE = 3; // ohne Zufall und mit genug Vorausschau, um jede ungedeckte Figur zu finden

// Unveränderlich, jeder Zug liefert ein neues Spiel
export interface Haltespiel {
  readonly g: Stellung;
  readonly soll: number; // 1 beim Halten, 0 beim Remis
  readonly ziel: number; // so viele Züge sind zu überstehen
  readonly zuege: number;
  readonly wahl: number | null;
  readonly falsch: number | null;
  readonly zeig: number | null; // Ziel des Tipps
  readonly letzter: Lernpfeil | null; // Zug des Gegners
  readonly geschlagen: number; // Figur, die der Gegner zuletzt geschlagen hat
  readonly ergebnis: 'gut' | 'weg' | null; // weg: Vorsprung verloren
}

const verloren = (g: Stellung, p: Seite) => g.max[p] - engine.zahl(g, p);
const vorsprung = (g: Stellung) => verloren(g, 1) - verloren(g, 0);

export function beginne({ g, max, ruhe }: Halteaufgabe): Haltespiel {
  const neu: Stellung = { ...engine.kopie(g), max, quiet: ruhe };
  return {
    g: neu,
    soll: vorsprung(neu),
    ziel: (engine.QUIET - ruhe) / 2,
    zuege: 0,
    wahl: null,
    falsch: null,
    zeig: null,
    letzter: null,
    geschlagen: 0,
    ergebnis: null,
  };
}

function ergebnis(s: Haltespiel): Haltespiel['ergebnis'] {
  const e = engine.ende(s.g);
  if (e) return e.sieger === 0 || (e.sieger < 0 && !s.soll) ? 'gut' : 'weg';
  if (s.g.turn === 0 && s.zuege === s.ziel) return vorsprung(s.g) >= s.soll ? 'gut' : 'weg';
  return null;
}

function antworte(s: Haltespiel): Haltespiel {
  const r = engine.bot(s.g, STAERKE, 600);
  const weg = r.from >= 0 ? engine.weglauf(s.g, r) : null;
  const neu: Haltespiel = {
    ...s,
    g: nachZug(s.g, r),
    letzter: weg && {
      von: r.from,
      nach: r.to,
      weg: [weg[0], weg[1]],
      springer: r.t === 2,
      art: 'gegner',
    },
    geschlagen: r.from >= 0 ? s.g.b[r.to] : 0,
  };
  return { ...neu, ergebnis: ergebnis(neu) };
}

// Tipp auf Feld z: eigene Figur wählen oder ziehen, dann antwortet der Bot. Liefert s selbst, wenn sich nichts ändert.
export function ziehe(s: Haltespiel, z: number): Haltespiel {
  if (s.ergebnis) return s;
  if (s.g.b[z] > 0) return { ...s, wahl: z, falsch: null, zeig: null };
  if (s.wahl === null) return s;
  const m = engine.zuege(s.g).find((x) => x.from === s.wahl && x.to === z);
  if (!m) return { ...s, falsch: z, zeig: null };
  const neu: Haltespiel = {
    ...s,
    g: nachZug(s.g, m),
    zuege: s.zuege + 1,
    wahl: null,
    falsch: null,
    zeig: null,
    letzter: null,
    geschlagen: 0,
  };
  const fertig = ergebnis(neu);
  if (fertig) return { ...neu, ergebnis: fertig };
  // Hat der Gegner geschlagen und Hell holt es nicht sofort zurück, ist es vorbei
  if (vorsprung(neu.g) < neu.soll) return { ...neu, ergebnis: 'weg' };
  return antworte(neu);
}

// Markiert den besten Zug
export function tipp(s: Haltespiel): Haltespiel {
  const m = engine.beste(s.g, 1, null, 400).liste[0];
  return { ...s, wahl: m.from, zeig: m.to, falsch: null };
}

function erfolgText(s: Haltespiel): Textpaar {
  const e = engine.ende(s.g);
  if (e?.grund === 'figuren')
    return [
      L('Gewonnen!', 'You win!'),
      L('Dem Gegner bleibt nur eine Figur.', 'Your opponent has one piece left.'),
    ];
  if (e && e.sieger < 0)
    return [
      L('Remis gerettet!', 'Draw saved!'),
      L(
        '10 Züge ohne Schlagen, und beide haben gleich viel verloren.',
        '10 moves without a capture, and both sides have lost the same.',
      ),
    ];
  if (e)
    return [
      L('Gewonnen!', 'You win!'),
      L(
        '10 Züge ohne Schlagen, und du hast weniger Figuren verloren.',
        '10 moves without a capture, and you have lost fewer pieces.',
      ),
    ];
  return [
    s.soll ? L('Vorsprung gehalten!', 'Lead kept!') : L('Gut verteidigt!', 'Well defended!'),
    L(
      'Nach jedem Schlag zählen die 10 Züge in einer Partie von vorn.',
      'In a game, the 10 moves start over after every capture.',
    ),
  ];
}

// {frage, text: [Titel, Text]}: frage, solange noch nichts geschehen ist
export function haltenText(s: Haltespiel): { frage?: boolean; text: Textpaar } {
  const noch = s.ziel - s.zuege;
  if (s.falsch !== null)
    return {
      text: [
        L('Dort kommt sie nicht hin', 'It cannot get there'),
        L('Diese Figur zieht anders.', 'This piece moves differently.'),
      ],
    };
  if (s.ergebnis === 'gut') return { text: erfolgText(s) };
  if (s.ergebnis)
    return {
      text: [
        s.soll
          ? L('Dein Vorsprung ist weg', 'Your lead is gone')
          : L('Jetzt liegst du hinten', 'Now you are behind'),
        L(
          'Eine Figur stand ungeschützt. Schau vor jedem Zug, was der Gegner schlagen kann.',
          'A piece was left unprotected. Before every move, check what your opponent can capture.',
        ),
      ],
    };
  if (s.geschlagen)
    return {
      text: [
        L('Der Gegner hat geschlagen', 'Your opponent captured'),
        L('Kannst du zurückschlagen?', 'Can you recapture?'),
      ],
    };
  if (s.zuege)
    return {
      text: [
        L('Gut gehalten', 'Well held'),
        noch > 1
          ? L(
              `Noch ${noch} Züge. Was kann der Gegner schlagen?`,
              `${noch} moves to go. What can your opponent capture?`,
            )
          : L('Nur noch ein Zug.', 'Just one move to go.'),
      ],
    };
  const [ich, gegner] = [verloren(s.g, 0), verloren(s.g, 1)],
    figuren = L(ich === 1 ? 'Figur' : 'Figuren', ich === 1 ? 'piece' : 'pieces');
  return {
    frage: true,
    text: s.soll
      ? [
          L('Bring es nach Hause', 'Bring it home'),
          L(
            `Du hast ${ich} ${figuren} verloren, der Gegner ${gegner}. Übersteh noch ${s.ziel} Züge, ohne dass er schlägt, dann gewinnst du.`,
            `You have lost ${ich} ${figuren}, your opponent ${gegner}. Survive ${s.ziel} more moves without a capture and you win.`,
          ),
        ]
      : [
          L('Rette das Remis', 'Save the draw'),
          L(
            `Der Gegner steht stärker, aber ihr habt beide ${ich} ${figuren} verloren. Übersteh noch ${s.ziel} Züge, ohne dass er schlägt.`,
            `Your opponent is stronger, but you have both lost ${ich} ${figuren}. Survive ${s.ziel} more moves without a capture.`,
          ),
        ],
  };
}
