import * as engine from '../../engine/index.js';
import { sichern, state } from '../../state/zustand.js';
import { geheZu } from '../../router.js';
import { brichAb, weiter } from './ablauf.js';
import { sprich } from './spruch.js';
import { zufallsstart } from './zufallsstart.js';

// Beginnt eine Partie mit den Einstellungen o, im Armee-Modus mit den gekauften Figuren
export function neuesSpiel(o, armeen) {
  brichAb();
  state.rueckblick = null;
  state.raetsel = null;
  state.hand = 4;
  state.partie = {
    ...state.partie,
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
  };
  state.einkauf = null;
  sichern();
  geheZu('partie');
  sprich();
  weiter();
}
