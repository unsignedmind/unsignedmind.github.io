import { geheZu } from '../../router.ts';
import { setzePartie, sichern } from '../../state/partie.ts';
import { rueckblickLager } from '../../state/rueckblick.ts';
import type { Rueckblick } from '../../state/typen.ts';
import { brichAb, weiter } from '../partie/ablauf.ts';
import { nachRueckfrage } from '../partie/rueckfrage.ts';
import { verlasseRueckblick } from './analyse.ts';

// Gegen den Bot geht es ab hier immer mit Coach weiter. wahl merkt sich die eigene Einstellung für die nächste neue Partie.
function spieleAb({ q, pos, i }: Rueckblick) {
  const k = pos[i].h;
  const { g, letzt, weg } = q.hist[k];
  brichAb();
  verlasseRueckblick();
  setzePartie({
    o: {
      ...q.o,
      gewertet: false,
      hilfe: q.o.sp === 1 || !!q.o.hilfe,
      wahl: q.o.wahl ?? !!q.o.hilfe,
    },
    g,
    letzt,
    weg,
    hist: q.hist.slice(0, k),
    aus: '',
    decke: null,
    bereit: false,
    da: true,
    gezaehlt: true,
    pid: null,
    variante: true,
    remisBei: null,
    wertung: null,
    kronen: null,
    erfolge: null,
    verloren: false,
  });
  sichern();
  geheZu('partie');
  weiter();
}

// Spielt ab dem gezeigten Zug neu. Aus dem Archiv heraus kann das eine laufende Partie kosten.
export function abHier(): void {
  const { r } = rueckblickLager.lies();
  if (!r || r.i >= r.pos.length - 1) return;
  if (r.archiv) nachRueckfrage(() => spieleAb(r));
  else spieleAb(r);
}
