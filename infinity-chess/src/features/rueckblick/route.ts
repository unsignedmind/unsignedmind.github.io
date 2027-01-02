import * as engine from '../../engine/index.js';
import type { Routenhaken } from '../../router.ts';
import { hatZuege } from '../../state/abfragen.ts';
import { partieLager } from '../../state/partie.ts';
import { rueckblickLager } from '../../state/rueckblick.ts';
import { tischLager } from '../../state/tisch.ts';
import { rueckblick, verlasseRueckblick } from './analyse.ts';

export const rueckblickHaken: Routenhaken = {
  // Ohne beendete Partie geht es zum Menü
  pruefe() {
    if (rueckblickLager.lies().r) return null;
    const { partie } = partieLager.lies();
    if (!engine.ende(partie.g) || !partie.da || !hatZuege(partie)) return 'menue';
    void rueckblick(); // kommt mit fertiger Vorbereitung hierher zurück
    return false;
  },
  verlasse() {
    const { r } = rueckblickLager.lies();
    if (!r) return;
    if (!r.archiv) tischLager.setze({ endeZu: true }); // das Ergebnis ist bekannt, zurück geht es zum Brett
    verlasseRueckblick();
  },
};
