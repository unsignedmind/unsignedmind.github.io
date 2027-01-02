import { naechsterBot } from '../../data/botelo.js';
import { ANFANGS_ELO } from '../../lib/elo.js';
import { geheZu } from '../../router.ts';
import { setzePartie, sichern } from '../../state/partie.ts';
import { rueckblickLager } from '../../state/rueckblick.ts';
import type { Einstellung, Rueckblick } from '../../state/typen.ts';
import { brichAb, weiter } from '../partie/ablauf.ts';
import { nachRueckfrage } from '../partie/rueckfrage.ts';
import { verlasseRueckblick } from './analyse.ts';

// Aus einer Online-Partie wird eine gegen den Bot, der dem Gegner am nächsten kommt
function ohneNetz({ online, ...o }: Einstellung): Einstellung {
  return o.sp === 3
    ? { ...o, sp: 1, elo: naechsterBot(o.art, o.n, online?.elo ?? ANFANGS_ELO) }
    : o;
}

// Gegen den Bot geht es ab hier immer mit Coach weiter. wahl merkt sich die eigene Einstellung für die nächste neue Partie.
function spieleAb({ q, pos, i }: Rueckblick) {
  const k = pos[i].h;
  const { g, letzt, weg } = q.hist[k];
  const o = ohneNetz(q.o);
  brichAb();
  verlasseRueckblick();
  setzePartie({
    o: {
      ...o,
      gewertet: false,
      hilfe: o.sp === 1 || !!o.hilfe,
      wahl: o.wahl ?? !!o.hilfe,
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
