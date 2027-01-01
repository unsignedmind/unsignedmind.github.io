import { L } from '../../i18n/sprache.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

export const RegelnHilfen = () => (
  <Bildschirm route="regeln-hilfen" klasse="text">
    <Kopf titel={L('Coach, Zeit und Elo', 'Coach, clock and Elo')} />
    <div>
      <h2>{'Coach'}</h2>
      <p>
        {L(
          'Du kannst ihn für Partien gegen den Bot einschalten. „Tipp“ hilft in Stufen: erst ein Denkanstoß, dann der beste Zug mit Begründung, dann der Vergleich mit einem naheliegenden anderen. Nach deinen eigenen Zügen sagt er dir, was gut war und was nicht.',
          'You can turn it on for games against the bot. “Hint” helps in steps: first a nudge, then the best move and why, then a comparison with a tempting alternative. After your own moves it tells you what was good and what was not.',
        )}
      </p>
      <p>
        {L(
          'Ist die Partie bei gutem Spiel des Gegners nicht mehr zu gewinnen, sagt er dir auch das. „Zum Fehler“ bringt dich dann zurück zu dem Zug, vor dem sie noch offen war. Mit Zeitlimit geht das nicht.',
          'If the game can no longer be won against good play, it tells you that too. “To mistake” then takes you back to the move before which it was still open. This is not available with a time limit.',
        )}
      </p>
      <p>
        {L(
          'Beim Aufstellen siehst du jede Figur erst als Vorschau: Violett sind alle Felder, die sie von dort erreicht, auch wenn schon eine Figur darauf steht. Gegnerische Figuren, die sie schlagen könnte, bekommen einen roten Ring. Tippe ein anderes Feld an, um zu vergleichen. Mit „Hier setzen“ oder einem zweiten Tipp auf das Feld steht sie fest.',
          'While setting up, you first see each piece as a preview: purple marks every square it can reach from there, even if a piece is already on it. Enemy pieces it could capture get a red ring. Tap another square to compare. “Place here” or a second tap on the square confirms it.',
        )}
      </p>
      <p>
        {L(
          'Ein Ausrufezeichen markiert deine bedrohten Figuren. Tippe eine gegnerische Figur an, um in Violett zu sehen, welche Felder sie erreicht. Steht dort eine Figur des Gegners, ist sie gedeckt: Schlägst du sie, kann zurückgeschlagen werden. Hast du eine eigene Figur ausgewählt, die sie schlagen kann, dann schlägst du stattdessen.',
          'An exclamation mark shows which of your pieces are threatened. Tap an enemy piece to see in purple which squares it can reach. If another enemy piece stands there, it is protected: capture it and you can be captured back. If you have selected a piece of yours that can capture it, you capture instead.',
        )}
      </p>
      <h2>{L('Rauszoomen', 'Zooming out')}</h2>
      <p>
        {L(
          '„Rauszoomen“ zeigt drei Felder über jeden Rand hinaus. Das eigentliche Brett ist weiß umrandet. Außen siehst du den direkten Weg der Figur, innen, wo sie dadurch auf dem Brett landet. Du kannst das Brett auch mit zwei Fingern klein und groß ziehen.',
          '“Zoom out” shows three squares beyond every edge. The actual board has a white outline. Outside it you see the direct path of the piece, inside it where the piece ends up on the board. You can also pinch the board with two fingers to zoom out and in.',
        )}
      </p>
      <p>
        {L(
          'Im Coach ist das immer dabei. Für andere Partien schaltest du es beim Einrichten frei, auch zu zweit. Während der Partie lässt sich das nicht mehr ändern.',
          'It is always included with the coach. For other games, allow it when you set up the game, also for two players. It cannot be changed during the game.',
        )}
      </p>
      <h2>{L('Zeitlimit', 'Time limit')}</h2>
      <p>
        {L(
          'Beim Aufstellen läuft die Zeit erst, wenn deine erste Figur steht. Steht alles, habt ihr beide 5 Sekunden, um euch das Brett anzusehen. In dieser Zeit wird noch nicht gezogen.',
          'While setting up, the clock starts once your first piece is placed. When everything is set, both sides have 5 seconds to look at the board. Nobody moves during that time.',
        )}
      </p>
      <p>
        {L(
          'Läuft die Zeit ab, macht der Zufall einen Zug für dich. Rückgängig machen geht dann nicht.',
          'If time runs out, a random move is played for you. Undo is not available with a time limit.',
        )}
      </p>
      <h2>{'Elo'}</h2>
      <p>
        {L(
          'Für jeden Modus und jede Brettgröße hast du eine eigene Elo. Sie beginnt bei 800 und ändert sich nur, wenn du eine Partie beim Einrichten auf „Gewertet“ stellst. Ein Sieg gegen einen stärkeren Bot bringt viel, einer gegen einen schwächeren wenig. Die ersten 10 Partien zählen jeweils doppelt.',
          'You have a separate Elo for each mode and board size. It starts at 800 and only changes when you set a game to “Rated” during setup. Beating a stronger bot earns a lot, beating a weaker one little. The first 10 games of each count double.',
        )}
      </p>
      <p>
        {L(
          'Gewertete Partien spielst du ohne Coach, Rückgängig, Zeitlimit und „Rest zufällig“. Schließt du die App, kannst du später weiterspielen. Beginnst du stattdessen eine neue Partie, zählt die alte als Niederlage, sobald du etwas gesetzt oder gezogen hast.',
          'Rated games have no coach, undo, time limit or “Place the rest”. If you close the app, you can continue later. If you start a new game instead, the old one counts as a loss once you have placed or moved a piece.',
        )}
      </p>
      <h2>{L('Rückblick', 'Review')}</h2>
      <p>
        {L(
          'Nach jeder Partie siehst du, wo sie gekippt ist, und zu jedem Zug die drei stärksten Möglichkeiten. „Guter Zug“ heißt: fast so stark wie der beste. Von jeder Stellung aus kannst du neu weiterspielen, gegen den Bot dann mit Coach. Ältere Partien findest du in deinem Profil.',
          'After every game you see where it turned, and the three strongest options for each move. “Good move” means almost as strong as the best one. You can play on from any position, against the bot with the coach on. Older games are in your profile.',
        )}
      </p>
      <h2>{L('Tagesrätsel', 'Daily puzzles')}</h2>
      <p>
        {L(
          'Jeden Tag drei Aufgaben. Kurz: gewinne in 2 oder 3 Zügen. Lang: gewinne in 4 oder 5 Zügen. Beide haben genau einen richtigen ersten Zug. Bei der ganzen Partie spielst du von einem vollen Brett aus gegen den Bot auf Mittel.',
          'Three challenges every day. Short: win in 2 or 3 moves. Long: win in 4 or 5 moves. Both have exactly one correct first move. In the full game you play from a full board against the medium bot.',
        )}
      </p>
      <p>
        {L(
          'Mit „Hilfen aus“ werden Zugfelder und schlagbare Figuren nicht mehr markiert, und das Brett lässt sich nicht rauszoomen. Sonst zoomst du mit der Lupe oben rechts oder mit zwei Fingern.',
          '“Markers off” stops highlighting moves and pieces you can capture, and turns off zooming out. Otherwise, zoom with the magnifier at the top right or with two fingers.',
        )}
      </p>
    </div>
  </Bildschirm>
);
