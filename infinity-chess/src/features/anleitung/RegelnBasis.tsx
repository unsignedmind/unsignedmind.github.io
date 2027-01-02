import { L } from '../../i18n/sprache.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

export const RegelnBasis = () => (
  <Bildschirm route="regeln-basis" klasse="text">
    <Kopf titel={L('Grundregeln', 'Basics')} />
    <ol>
      <li>
        <b>{L('Offene Ränder:', 'Open edges:')}</b>
        {' ' +
          L(
            'Alle vier Seiten sind verbunden. Der blasse Rahmen zeigt, was jenseits des Randes liegt. Du kannst auch dort hintippen.',
            'All four sides are connected. The pale frame shows what lies beyond the edge. You can tap there too.',
          )}
      </li>
      <li>
        <b>{L('Aufstellen:', 'Setting up:')}</b>
        {' ' +
          L(
            'Ihr setzt abwechselnd je eine Figur auf ein freies Feld. Wer nicht zuerst zieht, setzt zuerst. Bauern dürfen nicht in die hinterste gegnerische Reihe.',
            "Take turns placing one piece on an empty square. Whoever does not move first places first. Pawns may not go on the opponent's back row.",
          )}
      </li>
      <li>
        <b>{L('Ausgleich:', 'Balance:')}</b>
        {' ' +
          L(
            'Wer nicht zuerst zieht, bekommt einen Bauern mehr, im Armee-Modus 2 Punkte mehr.',
            'Whoever does not move first gets an extra pawn, or 2 extra points in Army mode.',
          )}
      </li>
      <li>
        <b>{L('Ziehen:', 'Moving:')}</b>
        {' ' +
          L(
            'Hell spielt nach oben, Dunkel nach unten. Auf ein Feld mit einer gegnerischen Figur ziehen heißt schlagen.',
            'Light plays upwards, Dark downwards. Moving onto a square with an enemy piece captures it.',
          )}
      </li>
      <li>
        <b>{L('Sieg:', 'Winning:')}</b>
        {' ' +
          L('Wer nur noch eine Figur hat, verliert.', 'Whoever has only one piece left loses.')}
      </li>
      <li>
        <b>{L('Kein Weglaufen:', 'No running away:')}</b>
        {' ' +
          L(
            'Nach 10 Zügen pro Seite ohne Schlagen gewinnt, wer weniger Figuren verloren hat. Bei Gleichstand ist es remis.',
            'After 10 moves each without a capture, whoever has lost fewer pieces wins. If it is equal, the game is a draw.',
          )}
      </li>
      <li>
        <b>{L('Kein Zug möglich:', 'No move possible:')}</b>
        {' ' + L('Dann wird ausgesetzt.', 'You pass.')}
      </li>
    </ol>
  </Bildschirm>
);
