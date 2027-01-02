// Fragen und Erklärungen der Lektionen. Eine Frage muss immer eindeutig sagen, wer schlägt.
import * as engine from '../../engine/index.js';
import { L, NAME } from '../../i18n/sprache.ts';

export type Textpaar = readonly [titel: string, text: string];
// Was die Texte von einer Aufgabe wissen müssen
type Aufgabe = Pick<engine.Uebung, 'g' | 'wer' | 'von' | 'nach' | 'weg'>;

export const klein = (t: number) => NAME[t].toLowerCase();
const DAT = ['', 'deinem Bauern', 'deinem Springer', 'deinem Läufer', 'deinem Turm', 'deiner Dame'];
const AKK = ['', 'deinen Bauern', 'deinen Springer', 'deinen Läufer', 'deinen Turm', 'deine Dame'];

export function frageText(u: Aufgabe): Textpaar {
  const t = Math.abs(u.g.b[u.wer ? u.nach : u.von]);
  return [
    u.wer
      ? L(`Welche dunkle Figur bedroht ${AKK[t]}?`, `Which dark piece threatens your ${klein(t)}?`)
      : L(
          `Welche Figur kannst du mit ${DAT[t]} schlagen?`,
          `Which piece can you capture with your ${klein(t)}?`,
        ),
    L('Es ist genau eine. Tippe sie an.', 'There is exactly one. Tap it.'),
  ];
}

// Woran es lag, wenn auf eine falsche dunkle Figur s getippt wurde
export function falschText(u: Aufgabe, s: number, sperre: number | null): Textpaar {
  const t = Math.abs(u.g.b[u.wer ? s : u.von]);
  const dame = t === 5;
  const titel = u.wer
    ? L('Von dort droht nichts', 'No threat from there')
    : L(`Dort kommt ${dame ? 'sie' : 'er'} nicht hin`, 'It cannot get there');
  if (sperre !== null)
    return [
      titel,
      L(
        'Die Richtung stimmt, aber die rot unterlegte Figur steht im Weg.',
        'The direction is right, but the piece marked in red is in the way.',
      ),
    ];
  const figur = L(
    (u.wer ? (dame ? 'Diese ' : 'Dieser ') : dame ? 'Deine ' : 'Dein ') + NAME[t],
    (u.wer ? 'This ' : 'Your ') + klein(t),
  );
  return [
    titel,
    figur +
      [
        '',
        u.wer
          ? L(
              ' schlägt nur ein Feld schräg nach unten.',
              ' only captures one square diagonally down.',
            )
          : L(
              ' schlägt nur ein Feld schräg nach oben.',
              ' only captures one square diagonally up.',
            ),
        L(
          ' springt zwei Felder geradeaus und eins zur Seite.',
          ' jumps two squares straight and one to the side.',
        ),
        L(' zieht nur schräg.', ' only moves diagonally.'),
        L(' zieht nur gerade.', ' only moves straight.'),
        L(
          ' zieht gerade oder schräg, wechselt aber unterwegs nicht die Richtung.',
          ' moves straight or diagonally, but never changes direction on the way.',
        ),
      ][t],
  ];
}

// Wo der Doppelgänger steht: gegenüber dem Rand, über den der Weg führt
function platz(raender: readonly engine.Rand[]): string {
  if (raender.length > 1) {
    const oben = raender.includes('u'),
      links = raender.includes('r');
    return L(
      `draußen an der Ecke ${oben ? 'oben' : 'unten'} ${links ? 'links' : 'rechts'}`,
      `outside the ${oben ? 'top' : 'bottom'} ${links ? 'left' : 'right'} corner`,
    );
  }
  return {
    o: L('unter dem Brett', 'below the board'),
    u: L('über dem Brett', 'above the board'),
    l: L('rechts neben dem Brett', 'to the right of the board'),
    r: L('links neben dem Brett', 'to the left of the board'),
  }[raender[0]];
}

function schritte([dr, dc]: engine.Schritt, springer: boolean): string {
  const senk = dr < 0 ? L('oben', 'up') : L('unten', 'down'),
    waag = dc < 0 ? L('links', 'left') : L('rechts', 'right');
  if (springer) {
    const beide = [
      L(`${Math.abs(dr)} nach ${senk}`, `${Math.abs(dr)} ${senk}`),
      L(`${Math.abs(dc)} nach ${waag}`, `${Math.abs(dc)} ${waag}`),
    ];
    return (Math.abs(dr) === 2 ? beide : beide.reverse()).join(', ');
  }
  const k = Math.max(Math.abs(dr), Math.abs(dc)),
    felder = L(`${k} ${k === 1 ? 'Feld' : 'Felder'}`, `${k} ${k === 1 ? 'square' : 'squares'}`);
  if (dr && dc)
    return L(`${felder} schräg nach ${senk} ${waag}`, `${felder} diagonally ${senk} and ${waag}`);
  return L(`${felder} nach ${dr ? senk : waag}`, `${felder} ${dr ? senk : waag}`);
}

export function wegText(u: Aufgabe): string {
  const t = Math.abs(u.g.b[u.von]);
  const wo = platz(engine.raender(u.g.f.n, u.von, u.weg));
  const akk = (t === 5 ? 'die ' : 'den ') + NAME[t] + (t === 1 ? 'n' : '');
  return L(
    `Denk dir ${akk} noch einmal ${wo}. Von dort: ${schritte(u.weg, t === 2)}.`,
    `Imagine the ${klein(t)} a second time ${wo}. From there: ${schritte(u.weg, t === 2)}.`,
  );
}

const LOB = () => [
  L('Richtig!', 'Correct!'),
  L('Gut gesehen!', 'Well spotted!'),
  L('Genau!', 'Exactly!'),
];

// Überschrift nach der Antwort, je nachdem wie sie zustande kam
export const loesungTitel = (u: { gezeigt: boolean; fehler: number; von: number }): string =>
  u.gezeigt
    ? L('So geht es', 'This is how')
    : u.fehler
      ? L('Jetzt stimmt es!', 'Now you have it!')
      : LOB()[u.von % 3];
