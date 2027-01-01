// Übungen „Vorsprung halten“ und „Remis retten“: das Ende einer Partie gegen den Bot. Nach den letzten Zügen ohne Schlagen
// zählt, wer weniger verloren hat. Beim Remis haben beide gleich viel verloren.
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.js';

const STAERKE = 3; // ohne Zufall und mit genug Vorausschau, um jede ungedeckte Figur zu finden

export function beginne({ g, max, ruhe }) {
  const neu = Object.assign(engine.kopie(g), { max, quiet: ruhe });
  return {
    g: neu,
    soll: vorsprung(neu), // 1 beim Halten, 0 beim Remis
    ziel: (engine.QUIET - ruhe) / 2, // so viele Züge sind zu überstehen
    zuege: 0,
    wahl: null,
    falsch: null,
    zeig: null, // Ziel des Tipps
    letzter: null, // Pfeil zum Zug des Gegners
    geschlagen: 0, // Figur, die der Gegner zuletzt geschlagen hat
    ergebnis: null, // gut, weg (Vorsprung verloren)
  };
}

const verloren = (g, p) => g.max[p] - engine.zahl(g, p);
const vorsprung = (g) => verloren(g, 1) - verloren(g, 0);

function pruefe(s) {
  const e = engine.ende(s.g);
  if (e) s.ergebnis = e.sieger === 0 || (e.sieger < 0 && !s.soll) ? 'gut' : 'weg';
  else if (s.g.turn === 0 && s.zuege === s.ziel)
    s.ergebnis = vorsprung(s.g) >= s.soll ? 'gut' : 'weg';
  return s.ergebnis;
}

// Tipp auf Feld z: eigene Figur wählen oder ziehen, dann antwortet der Bot. Liefert, ob sich etwas geändert hat.
export function ziehe(s, z) {
  if (s.ergebnis) return false;
  s.falsch = s.zeig = null;
  if (s.g.b[z] > 0) {
    s.wahl = z;
    return true;
  }
  if (s.wahl === null) return false;
  const m = engine.zuege(s.g).find((x) => x.from === s.wahl && x.to === z);
  if (!m) {
    s.falsch = z;
    return true;
  }
  s.g = engine.kopie(s.g); // eine neue Stellung, damit das Brett neu aufgebaut wird
  engine.mach(s.g, m);
  s.zuege++;
  Object.assign(s, { wahl: null, zeig: null, letzter: null, geschlagen: 0 });
  // Hat der Gegner geschlagen und Hell holt es nicht sofort zurück, ist es vorbei
  if (pruefe(s)) return true;
  if (vorsprung(s.g) < s.soll) {
    s.ergebnis = 'weg';
    return true;
  }
  const r = engine.bot(s.g, STAERKE, 600);
  if (r.from >= 0) {
    s.letzter = {
      von: r.from,
      nach: r.to,
      weg: engine.weglauf(s.g, r),
      springer: r.t === 2,
      art: 'gegner',
    };
    s.geschlagen = s.g.b[r.to];
  }
  engine.mach(s.g, r);
  pruefe(s);
  return true;
}

// Markiert den besten Zug
export function tipp(s) {
  const m = engine.beste(s.g, 1, null, 400).liste[0];
  Object.assign(s, { wahl: m.from, zeig: m.to, falsch: null });
}

function erfolgText(s) {
  const e = engine.ende(s.g);
  if (e?.grund === 'figuren')
    return [
      L('Gewonnen!', 'You win!'),
      L('Dem Gegner bleibt nur eine Figur.', 'Your opponent has one piece left.'),
    ];
  if (e?.sieger < 0)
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
export function haltenText(s) {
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
