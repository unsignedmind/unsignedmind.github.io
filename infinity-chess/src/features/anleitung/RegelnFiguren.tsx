import * as engine from '../../engine/index.js';
import { L, NAME } from '../../i18n/sprache.ts';
import { MiniBrett } from '../../ui/Figur.tsx';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

const arten = (): readonly [figur: number, text: string][] => [
  [
    4,
    L(
      'Gerade, beliebig weit. Eine Figur im Weg stoppt ihn.',
      'Straight, any distance. A piece in the way stops it.',
    ),
  ],
  [
    3,
    L(
      'Schräg, beliebig weit, auch über den Rand. Eine Figur im Weg stoppt ihn.',
      'Diagonally, any distance, across the edge too. A piece in the way stops it.',
    ),
  ],
  [
    2,
    L(
      'Zwei vor, eins zur Seite. Springt über alles hinweg.',
      'Two ahead, one to the side. Jumps over everything.',
    ),
  ],
  [
    1,
    L(
      'Ein Feld vor, schlägt schräg (Ringe). Über den gegnerischen Rand wird er zur Dame.',
      "One square ahead, captures diagonally (rings). Crossing the opponent's edge turns it into a queen.",
    ),
  ],
  [
    5,
    L(
      'Wie Turm und Läufer zusammen. Entsteht aus einem Bauern oder wird im Armee-Modus gekauft.',
      'Rook and bishop combined. Comes from a pawn or is bought in Army mode.',
    ),
  ],
];

// Die Zugweise berechnet die Spiellogik. s: Felder, auf die nur geschlagen wird
function Zugbild({ t }: { t: number }) {
  const feld = t === 1 ? 1 : 16;
  const b = Array.from({ length: 25 }, (_, s) => (s === feld ? t : 0));
  const klassen: Record<number, string> = {};
  engine.ziele(engine.stellung(engine.feld(5), b), feld, (z) => {
    klassen[z] = t === 1 ? 's' : 'z';
  });
  if (t === 1) klassen[21] = 'z';
  return <MiniBrett n={5} b={b} klassen={klassen} />;
}

export const RegelnFiguren = () => (
  <Bildschirm route="regeln-figuren" klasse="text">
    <Kopf titel={L('Figuren', 'Pieces')} />
    <div id="arten">
      {arten().map(([t, text]) => (
        <div key={t} className="art">
          <Zugbild t={t} />
          <div>
            <h2>{NAME[t]}</h2>
            <p>{text}</p>
          </div>
        </div>
      ))}
    </div>
  </Bildschirm>
);
