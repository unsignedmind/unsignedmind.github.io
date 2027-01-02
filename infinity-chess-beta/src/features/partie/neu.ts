import * as engine from '../../engine/index.js';
import { geheZu } from '../../router.ts';
import { partieLager, sichern } from '../../state/partie.ts';
import { tischLager } from '../../state/tisch.ts';
import type { Einstellung } from '../../state/typen.ts';
import { brichAb, weiter } from './ablauf.ts';
import { bereinigeAuswahl } from './auswahl.ts';
import { sprich } from './spruch.ts';
import { zufallsstart } from '../../data/zufallsstart.js';

// Beginnt eine Partie mit den Einstellungen o, im Armee-Modus mit den gekauften Figuren je Seite
export function neuesSpiel(o: Einstellung, armeen?: readonly (readonly number[])[]): void {
  brichAb();
  partieLager.setze(({ partie }) => ({
    partie: {
      ...partie,
      g:
        o.art === 'zufall'
          ? zufallsstart(o.n, o.start)
          : engine.neu({ n: o.n, modus: o.art, start: o.start, hand: armeen }),
      o,
      hist: [],
      letzt: null,
      weg: [[], []],
      aus: '',
      decke: null,
      da: true,
      gezaehlt: false,
      bereit: false,
      pid: null,
      variante: false,
      remisBei: null,
      wertung: null,
      kronen: null,
      erfolge: null,
      zurueck: false,
      verloren: false,
    },
  }));
  tischLager.setze({ hand: 4 });
  bereinigeAuswahl();
  sichern();
  geheZu('partie');
  sprich(); // erst jetzt, vorher ist die Partie nicht offen
  weiter();
}
