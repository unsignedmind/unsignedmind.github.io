import { heute } from '../../lib/zeit.ts';
import type { Routenhaken } from '../../router.ts';
import { raetselLager } from '../../state/raetsel.ts';
import { aufHeute } from './kalender.ts';
import { raetselStart, verlasseRaetsel } from './steuerung.ts';

export const raetselHaken: Routenhaken = {
  // Aus einer Aufgabe kommt man zu ihrem Tag zurück
  betrete(vorher) {
    if (vorher !== 'aufgabe') aufHeute();
  },
};

export const aufgabeHaken: Routenhaken = {
  pruefe() {
    if (raetselLager.lies().r) return null;
    raetselStart(heute()); // kommt mit geladenem Rätsel hierher zurück
    return false;
  },
  verlasse: verlasseRaetsel,
};
