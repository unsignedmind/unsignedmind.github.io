import { L } from '../../i18n/sprache.ts';
import { verbucheNiederlage } from '../../stand/statistik.ts';
import { hatGezogen, istGewertet, partieLaeuft } from '../../state/abfragen.ts';
import { frage } from '../../state/dialog.ts';
import { partieLager, sichern } from '../../state/partie.ts';
import { eloBei } from './beenden.ts';

// Führt fn aus, fragt aber vorher nach, wenn dadurch eine laufende Partie verloren geht
export function nachRueckfrage(fn: () => void): void {
  const { partie } = partieLager.lies();
  const gewertet = istGewertet(partie);
  if (!partieLaeuft(partie) || !(gewertet ? hatGezogen(partie, 0) : partie.hist.length > 1))
    return fn();
  if (gewertet)
    frage({
      titel: L('Gewertete Partie aufgeben?', 'Resign the rated game?'),
      text:
        L(
          'Deine angefangene Partie zählt dann als Niederlage. ',
          'Your unfinished game will count as a loss. ',
        ) + eloBei(partie.o, 'n'),
      ja: L('Aufgeben und neu starten', 'Resign and start new'),
      danach() {
        const { partie: jetzt } = partieLager.lies();
        // Hat der Bot sie inzwischen beendet, ist sie schon gezählt
        if (partieLaeuft(jetzt) && !jetzt.gezaehlt) {
          partieLager.setze({ partie: verbucheNiederlage(jetzt) });
          sichern();
        }
        fn();
      },
    });
  else
    frage({
      titel: L('Laufende Partie ersetzen?', 'Replace the current game?'),
      text: L(
        'Deine angefangene Partie geht dabei verloren.',
        'Your unfinished game will be lost.',
      ),
      ja: L('Neue Partie starten', 'Start new game'),
      danach: fn,
    });
}
