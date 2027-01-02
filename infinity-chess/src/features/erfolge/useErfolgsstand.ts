import { erfolgsstand } from '../../stand/erfolge.ts';
import { lernstand } from '../../stand/lernen.ts';
import { loesungen } from '../../stand/raetsel.ts';
import { useStand } from '../../state/hooks.ts';
import { useHeute } from '../../ui/useHeute.ts';

// Alles, woraus stand/erfolgtext.ts liest: Wer davon etwas zeigt, zeichnet bei jeder Änderung neu
export function useErfolgsstand(): void {
  useStand(erfolgsstand, (x) => x);
  useStand(lernstand, (x) => x);
  useStand(loesungen, (x) => x);
  useHeute(); // die Serie der Tagesrätsel reißt über Nacht
}
