// Fragen und Erklärungen der Strategie-Übungen. Die Gründe werden aus der Stellung abgelesen, damit sie immer stimmen.
import * as engine from '../../engine/index.js';
import { STRATEGIEN } from '../../data/strategielektionen.js';
import { L, NAME } from '../../i18n/sprache.ts';
import type { Stellung } from '../../state/typen.ts';
import {
  fuehrtUeberRand,
  nachZug,
  schluessel,
  zugVon,
  type Aufgabe,
  type Zugaufgabe,
  type Zugpaar,
} from './strategieaufgabe.ts';
import { klein, type Textpaar } from './text.ts';

const n = (t: number) => (t === 1 ? 'n' : '');
// Der Turm, die Dame; den Turm, die Dame; deinen Turm, deine Dame
const der = (t: number) => (t === 5 ? 'Die ' : 'Der ') + NAME[t];
const den = (t: number) => (t === 5 ? 'die ' : 'den ') + NAME[t] + n(t);
const deinen = (t: number) => (t === 5 ? 'deine ' : 'deinen ') + NAME[t] + n(t);

const trifft = (g: Stellung, s: number, z: number) => {
  let ja = false;
  engine.ziele(g, s, (q) => (ja ||= q === z));
  return ja;
};

export const regelName = (art: Aufgabe['art']): string => {
  const id = art === 'falle' ? 'schau' : art === 'umwandeln' ? 'laufen' : art;
  const l = STRATEGIEN.find((x) => x.uebung === id);
  return l ? L(l.de, l.en)[0] : '';
};

export function frageText(a: Exclude<Aufgabe, { max: unknown }>): Textpaar {
  if (a.art === 'reihenfolge')
    return [
      L('Welche Figur stellst du jetzt auf?', 'Which piece do you place now?'),
      L(
        'Ihr stellt abwechselnd auf. Der Gegner hat erst zwei Figuren gesetzt.',
        'You take turns placing pieces. Your opponent has only placed two so far.',
      ),
    ];
  if (a.art === 'setzen')
    return [
      L('Wohin mit dem Turm?', 'Where does the rook go?'),
      L(
        'Deine letzte Figur. Wähle eins der drei markierten Felder. Danach zieht der Gegner.',
        'Your last piece. Choose one of the three marked squares. Then your opponent moves.',
      ),
    ];
  if (a.gemischt)
    return [
      L('Dein Zug', 'Your move'),
      L(
        'Was ist hier am besten? Tippe erst deine Figur an, dann das Ziel.',
        'What is best here? Tap your piece first, then the target.',
      ),
    ];
  switch (a.art) {
    case 'laufen':
    case 'umwandeln':
      return [
        L('Laufen oder nicht?', 'Run or wait?'),
        L('Soll der markierte Bauer jetzt ziehen?', 'Should the marked pawn move now?'),
      ];
    case 'schau':
      return [
        L('Welche Figur bekommst du umsonst?', 'Which piece can you take for free?'),
        L('Dort kann niemand zurückschlagen. Tippe sie an.', 'No one can recapture there. Tap it.'),
      ];
    case 'stark':
    case 'falle':
      return [
        L('Was schlägst du?', 'What do you capture?'),
        L(
          'Tippe die Figur an, die dir am meisten bringt.',
          'Tap the piece that gains you the most.',
        ),
      ];
    case 'stellen':
      return a.hinweis
        ? [
            L('Wohin mit der markierten Figur?', 'Where does the marked piece go?'),
            L(
              'Schlagen wäre möglich, aber ein ruhiger Zug bringt mehr.',
              'You could capture, but a quiet move gains more.',
            ),
          ]
        : [
            L('Was ist dein bester Zug?', 'What is your best move?'),
            L(
              'Er schlägt nichts. Tippe erst deine Figur an, dann das Ziel.',
              'It captures nothing. Tap your piece first, then the target.',
            ),
          ];
    case 'hinten':
      return a.hinweis
        ? [
            L('Finde den besten Schlag', 'Find the best capture'),
            L(
              'Er führt über den Rand. Tippe erst deine Figur an, dann das Ziel.',
              'It goes across the edge. Tap your piece first, then the target.',
            ),
          ]
        : [
            L('Was ist dein bester Schlag?', 'What is your best capture?'),
            L(
              'Tippe erst deine Figur an, dann das Ziel.',
              'Tap your piece first, then the target.',
            ),
          ];
  }
}

// Was der Gegner nach dem Zug [von, nach] tut. Nur wenn er auf demselben Feld schlägt, schlägt er zurück.
function antwortSatz(a: Zugaufgabe, zug: Zugpaar, [von, nach]: Zugpaar): string {
  const g = nachZug(a, zug),
    wer = -g.b[von],
    opfer = g.b[nach];
  if (opfer > 0) {
    if (nach === zug[1] && a.g.b[zug[1]] < 0)
      return L(`${der(wer)} schlägt zurück.`, `The ${klein(wer)} recaptures.`);
    return L(
      `Dafür schlägt ${der(wer).replace('D', 'd')} ${deinen(opfer)}.`,
      `But then the ${klein(wer)} captures your ${klein(opfer)}.`,
    );
  }
  if (wer === 1 && von >= 20)
    return L(
      'Dafür wird ein Bauer des Gegners zur Dame.',
      "But then one of your opponent's pawns becomes a queen.",
    );
  return L('So lässt du eine gute Chance liegen.', 'You are letting a good chance slip.');
}

const nochmal = () => L(' Versuch es noch einmal.', ' Try again.');

export function schlechtText(a: Zugaufgabe, zug: Zugpaar): Textpaar {
  const antwort = a.schlecht.get(schluessel(zug));
  if (!antwort) return mittelText(a);
  const opfer = -a.g.b[zug[1]],
    zurueck = opfer > 0 && antwort[1] === zug[1],
    satz = antwortSatz(a, zug, antwort);
  if (a.art === 'setzen') {
    if (antwort[1] !== zug[1])
      return [
        L('Dort hilft er nicht', 'It does not help there'),
        satz.replace('Dafür', 'Danach').replace('But then', 'Then') + nochmal(),
      ];
    const wer = -nachZug(a, zug).b[antwort[0]];
    return [
      L('Dort steht er im Angriff', 'It is under attack there'),
      L(`${der(wer)} schlägt deinen Turm.`, `The ${klein(wer)} captures your rook.`) + nochmal(),
    ];
  }
  if (zurueck)
    return [L(`${der(opfer)} ist gedeckt`, `The ${klein(opfer)} is protected`), satz + nochmal()];
  return [
    nachZug(a, zug).b[antwort[1]] > 0
      ? L('Das kostet dich zu viel', 'That costs you too much')
      : L('Da war mehr drin', 'There was more in it'),
    satz + nochmal(),
  ];
}

export const mittelText = (a: Zugaufgabe): Textpaar => [
  L('Geht auch, aber …', 'Possible, but …'),
  a.art === 'stark' || a.art === 'falle'
    ? L('Hier ist noch mehr zu holen.', 'There is more to gain here.') + nochmal()
    : L('Es gibt noch etwas Besseres.', 'There is something better.') + nochmal(),
];

export const unerreichbarText = (a: Zugaufgabe, von: number | null): Textpaar => [
  L('Dort kommst du nicht hin', 'You cannot get there'),
  von === null
    ? L('Keine deiner Figuren kann dort schlagen.', 'None of your pieces can capture there.')
    : L(
        `${a.g.b[von] === 5 ? 'Deine' : 'Dein'} ${NAME[a.g.b[von]]} zieht anders.`,
        `Your ${klein(a.g.b[von])} moves differently.`,
      ),
];

// Warum der Turm auf s gut steht: Er deckt, was sonst verloren ginge, versperrt den Weg dorthin oder greift selbst an
function turmGrund(a: Zugaufgabe, s: number): string {
  const g = nachZug(a, [-1, s]);
  const drohungen = (a.felder ?? [])
    .map((f) => ({ f, z: a.schlecht.get(schluessel([-1, f])) }))
    .flatMap(({ f, z }) => (z && z[1] !== f && a.g.b[z[1]] > 0 ? [z] : []));
  for (const [von, nach] of drohungen) {
    const opfer = a.g.b[nach],
      wer = -a.g.b[von];
    if (!trifft(g, von, nach))
      return L(
        `Er versperrt ${wer === 5 ? 'der Dame' : `dem ${NAME[wer]}${n(wer)}`} den Weg zu ${opfer === 5 ? 'deiner Dame' : `deinem ${NAME[opfer]}${n(opfer)}`}.`,
        `It blocks the ${klein(wer)}'s path to your ${klein(opfer)}.`,
      );
    if (trifft(nachZug({ g }, [von, nach]), s, nach))
      return L(
        `Er deckt ${deinen(opfer)}: Schlägt der Gegner dort, schlägst du zurück.`,
        `It protects your ${klein(opfer)}: if your opponent captures there, you recapture.`,
      );
  }
  const bedroht = g.b.filter((x, z) => x < 0 && trifft(g, s, z)).length;
  if (bedroht > 1)
    return L(
      `Von hier bedroht er ${['', '', 'zwei', 'drei', 'vier'][bedroht] ?? bedroht} Figuren zugleich.`,
      `From here it threatens ${['', '', 'two', 'three', 'four'][bedroht] ?? bedroht} pieces at once.`,
    );
  if (!g.b.some((x, z) => x < 0 && trifft(g, z, s)))
    return L('Hier greift ihn niemand an.', 'Nothing attacks it here.');
  return L('Das ist hier der beste Platz.', 'This is the best spot here.');
}

// Warum der Zug gut ist
export function richtigText(a: Zugaufgabe, zug: Zugpaar): Textpaar {
  const [von, nach] = zug,
    { b } = a.g,
    t = b[von],
    opfer = -b[nach],
    rand =
      von >= 0 && fuehrtUeberRand(a.g, von, nach)
        ? L(' Der Weg führt über den Rand.', ' The path goes across the edge.')
        : '';
  switch (a.art) {
    case 'setzen':
      return [L('Der Turm sitzt!', 'The rook fits!'), turmGrund(a, nach)];
    case 'umwandeln':
      return [
        L('Richtig, lauf!', 'Right, run!'),
        L(
          'Er wird zur Dame, und niemand kann sie schlagen.',
          'It becomes a queen, and no one can capture it.',
        ),
      ];
    case 'schau':
      return [
        L('Umsonst!', 'For free!'),
        L('Niemand kann dort zurückschlagen.', 'No one can recapture there.') + rand,
      ];
    case 'stark':
      return [
        L('Die lohnt sich!', 'Worth it!'),
        L(
          `${der(opfer)} ist die stärkste Figur, die du bekommen kannst, und niemand schlägt zurück.`,
          `The ${klein(opfer)} is the strongest piece you can take, and no one recaptures.`,
        ) + rand,
      ];
    case 'stellen': {
      const zahl = engine.gabel(a.g, zugVon(a.g, von, nach))?.length ?? 0;
      return [
        L('Gut gestellt!', 'Well placed!'),
        L(
          `${der(t)} bedroht jetzt ${['', '', 'zwei', 'drei', 'vier'][zahl] ?? zahl} Figuren zugleich. Alle kann der Gegner nicht retten.`,
          `The ${klein(t)} now threatens ${['', '', 'two', 'three', 'four'][zahl] ?? zahl} pieces at once. Your opponent cannot save them all.`,
        ),
      ];
    }
    case 'falle':
      return [
        L('Gut aufgepasst!', 'Well spotted!'),
        L(
          'Die stärkere Figur ist gedeckt. Diese hier bekommst du umsonst.',
          'The stronger piece is protected. This one is free.',
        ) + rand,
      ];
    default:
      return [
        L('Gut gesehen!', 'Well spotted!'),
        L(
          `${der(t)} kommt über den Rand und schlägt ${den(opfer)}.`,
          `The ${klein(t)} comes across the edge and captures the ${klein(opfer)}.`,
        ),
      ];
  }
}

// Der Bauer soll stehen bleiben: Was geschähe, wenn er liefe
export function wartenText(a: Zugaufgabe, zug: Zugpaar, richtig: boolean): Textpaar {
  const antwort = a.schlecht.get(schluessel(zug));
  if (!antwort) return mittelText(a);
  const wer = -nachZug(a, zug).b[antwort[0]];
  return [
    richtig ? L('Richtig, noch warten', 'Right, wait') : L('Noch nicht', 'Not yet'),
    L(
      `${der(wer)} ${richtig ? 'würde' : 'schlägt'} ihn dort${richtig ? ' schlagen' : ''}. Warte, bis das Feld sicher ist.`,
      `The ${klein(wer)} ${richtig ? 'would capture' : 'captures'} it there. Wait until the square is safe.`,
    ),
  ];
}

export const reihenfolgeText = (t: number): Textpaar =>
  t === 1
    ? [
        L('Genau, der Bauer', 'Right, the pawn'),
        L(
          'Er verrät wenig, und der Turm bekommt später den besten Platz.',
          'It gives little away, and the rook gets the best spot later.',
        ),
      ]
    : [
        L('Zu früh', 'Too early'),
        L(
          `Jetzt kann der Gegner passend dagegen aufstellen. Heb dir ${den(t)} noch auf.`,
          `Now your opponent can place pieces to counter it. Save the ${klein(t)} for later.`,
        ),
      ];
