import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { wann } from '../../i18n/format.js';
import { L, MODI } from '../../i18n/sprache.js';
import { hatZuege, sichern, state } from '../../state/zustand.js';
import { AKTIONEN } from '../../ui/aktionsleiste.js';
import { registriereAnsicht } from '../../ui/ansicht.js';
import { beschreibe } from '../../ui/beschriftung.js';
import { geheZu, registriereRoute } from '../../router.js';
import { brichAb, weiter } from '../partie/ablauf.js';
import { nachRueckfrage } from '../partie/rueckfrage.js';
import { rueckblick } from './analyse.js';
import { zeichneRueck } from './ansicht.js';
import { blaettere, springe } from './blaettern.js';

export function initRueckblick() {
  registriereAnsicht('rueckblick', {
    zeichne: zeichneRueck,
    titel() {
      const { q, archiv } = state.rueckblick;
      return [
        L('Rückblick', 'Review'),
        MODI[q.o.art][0] + ', ' + (archiv ? wann(archiv) : beschreibe(q.o)),
      ];
    },
    klasse: () => 'rb',
  });
  registriereRoute('rueckblick', {
    pruefe() {
      if (state.rueckblick) return null;
      if (!engine.ende(state.partie.g) || !state.partie.da || !hatZuege(state.partie))
        return 'menue';
      rueckblick(); // kommt mit fertiger Vorbereitung hierher zurück
      return false;
    },
    verlasse() {
      if (!state.rueckblick) return;
      if (!state.rueckblick.archiv) state.endeZu = true;
      state.rueckblick = null;
    },
  });
  AKTIONEN.rueckblick = () => rueckblick();
  $('tafel').addEventListener('click', (e) => {
    if (!state.rueckblick) return;
    const a = e.target.closest('[data-alt]'),
      b = e.target.closest('[data-i]');
    if (a) {
      const k = +a.dataset.alt;
      springe(state.rueckblick.i, state.rueckblick.alt === k ? null : k);
      scrollTo({ top: 0, behavior: 'smooth' });
      $('tafel').querySelector(`[data-alt="${k}"]`)?.focus({ preventScroll: true });
    }
    if (b) {
      springe(+b.dataset.i);
      $('kurve').children[state.rueckblick.i]?.focus({ preventScroll: true });
    }
  });
  AKTIONEN.rbz = () => blaettere(-1);
  AKTIONEN.rbv = () => blaettere(1);
  AKTIONEN.rbw = () => springe(state.rueckblick.wende);
  // Gegen den Bot geht es ab hier immer mit Coach weiter. wahl merkt sich die eigene Einstellung für die nächste neue Partie.
  AKTIONEN.abhier = () => {
    const { q, archiv, pos, i } = state.rueckblick,
      k = pos[i].h,
      h = q.hist[k];
    const los = () => {
      brichAb();
      state.rueckblick = null;
      state.partie = {
        ...state.partie,
        o: {
          ...q.o,
          gewertet: false,
          hilfe: q.o.sp === 1 || !!q.o.hilfe,
          wahl: q.o.wahl ?? !!q.o.hilfe,
        },
        g: engine.kopie(h.g),
        letzt: h.letzt,
        weg: h.weg.map((a) => a.slice()),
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
      };
      sichern();
      geheZu('partie');
      weiter();
    };
    if (archiv) nachRueckfrage(los);
    else los();
  };
}
