import { anzahl, wann } from '../../i18n/format.ts';
import { L, MODI } from '../../i18n/sprache.ts';
import type { Fehlerart } from '../../online/fehler.ts';
import { botName, farbe, stufenName } from '../../ui/beschriftung.ts';
import type { Eintrag } from './eintrag.ts';

export const ausgangText = ({ von, sieger }: Eintrag): string =>
  sieger < 0
    ? L('Remis', 'Draw')
    : von === 'zwei'
      ? farbe(sieger as 0 | 1) + L(' gewinnt', ' wins')
      : sieger
        ? L('Verloren', 'Lost')
        : L('Gewonnen', 'Won');

// „gegen Mika (1043)“, „gegen Bot Minka (1000)“
export function gegnerText({ von, gegner, gegnerElo, partie }: Eintrag): string {
  if (von === 'zwei') return L('zu zweit an einem Gerät', 'two players on one device');
  const gegen = L('gegen ', 'against ');
  const klammer = (x: string | number | null | undefined) => (x ? ` (${x})` : '');
  if (von === 'online')
    return gegen + (gegner ?? L('gelöschten Spieler', 'deleted player')) + klammer(gegnerElo);
  if (!partie) return gegen + 'Bot';
  const name = botName(partie.o); // alte Partien haben statt einer Elo eine Stufe und keinen Namen
  return (
    gegen + (name === 'Bot' ? 'Bot' : 'Bot ' + name) + klammer(partie.o.elo || stufenName(partie.o))
  );
}

export const modusText = ({ art, n }: Eintrag): string => `${MODI[art][0]}, ${n}\u00a0×\u00a0${n}`;

export const wannText = ({ am, zuege, partie }: Eintrag): string =>
  `${wann(am)}, ${anzahl(zuege, L('Zug', 'move'), L('Züge', 'moves'))}` +
  (partie?.v ? L(', neu gespielt ab Rückblick', ', replayed from review') : '');

// Die Liste ist nicht vollständig
export const listenfehler = (art: Fehlerart): string =>
  art === 'kein-netz'
    ? L(
        'Keine Verbindung. Ältere Partien fehlen vielleicht.',
        'No connection. Older games may be missing.',
      )
    : L(
        'Deine Partien ließen sich nicht laden. Ältere fehlen vielleicht.',
        'Your games could not be loaded. Older ones may be missing.',
      );

// Eine einzelne Partie ging nicht auf
export const klemmtText = (art: Fehlerart | 'leer'): string =>
  art === 'leer'
    ? L(
        'Diese Partie endete vor dem ersten Zug, es gibt nichts anzusehen.',
        'This game ended before the first move, there is nothing to review.',
      )
    : art === 'kein-netz'
      ? L(
          'Keine Verbindung. Diese Partie liegt nicht auf diesem Gerät.',
          'No connection. This game is not stored on this device.',
        )
      : L(
          'Diese Partie ließ sich nicht öffnen. Versuche es noch einmal.',
          'This game could not be opened. Please try again.',
        );
