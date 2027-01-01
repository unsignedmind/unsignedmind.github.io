import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { botStaerke } from '../../data/botelo.js';
import { MODI } from '../../i18n/sprache.js';
import {
  darfZoom,
  erlaubteZuege,
  istBot,
  leereAuswahl,
  mitCoach,
  setzeZoom,
  sichern,
  state,
  zoomAn,
} from '../../state/zustand.js';
import { AKTIONEN } from '../../ui/aktionsleiste.js';
import { registriereAnsicht, zeichne } from '../../ui/ansicht.js';
import { betrachteGegner, waehleFigur } from '../../ui/auswahl.js';
import { beschreibe } from '../../ui/beschriftung.js';
import { spiele } from '../../ui/ton.js';
import { registriereRoute } from '../../router.js';
import { brichAb, merkeStellung, weiter, ziehe } from './ablauf.js';
import { schweig } from './spruch.js';
import { zeichnePartie } from './ansicht.js';
import { frageAufgeben, frageRemis } from './beenden.js';
import { holeRat, naechsterTipp, verwirfRat, wendeGesucht } from './coach.js';
import { initKneifen, kneifKlasse } from './kneifen.js';
import { initLohn } from './lohn.js';

// Tipp auf ein Feld: aufstellen, auswählen, ziehen oder mit Coach eine Figur ansehen
function tippePartie(s) {
  const zs = erlaubteZuege(),
    setz = engine.setzen(state.partie.g);
  if (mitCoach() && betrachteGegner(state.partie.g, s, zs, setz)) return zeichne();
  if (!zs.length) return zeichne();
  const m = setz
    ? zs.find((m) => m.t === state.hand && m.to === s)
    : waehleFigur(state.partie.g, s, zs);
  if (m && setz && mitCoach() && state.probe !== s) {
    state.probe = s;
    state.animation = { to: s, d: null };
    return zeichne();
  }
  if (m) ziehe(m);
  else zeichne();
}

// Zurück zum eigenen Zug, vor dem die Partie noch offen war
async function zurWende() {
  const ziel = await wendeGesucht();
  if (!ziel) return;
  const { hist } = state.partie,
    { g, letzt, weg } = hist[ziel.i];
  brichAb();
  Object.assign(state.partie, {
    g,
    letzt,
    weg,
    hist: hist.slice(0, ziel.i),
    aus: '',
    verloren: false,
  });
  state.kommentar = ziel.text;
  sichern();
  zeichne();
  weiter();
}

export function initPartie() {
  registriereAnsicht('partie', {
    zeichne: zeichnePartie,
    titel: () => [MODI[state.partie.o.art][0], beschreibe(state.partie.o)],
    klasse: () =>
      `${state.vorbereitung !== null ? 'vorlauf ' : ''}${darfZoom() ? 'zweizeilig ' : ''}${kneifKlasse()}`,
    tippe: tippePartie,
  });
  registriereRoute('partie', {
    pruefe: () => (state.partie.da ? null : 'menue'),
    verlasse: schweig,
    danach() {
      if (state.rat && state.rat.m.from >= 0) {
        state.auswahl = state.rat.m.from;
        zeichne();
      }
      if (state.partie.coach && !istBot()) holeRat();
    },
  });

  initKneifen();
  initLohn();

  AKTIONEN.tipp = naechsterTipp;
  AKTIONEN.aufgeben = frageAufgeben;
  AKTIONEN.remis = frageRemis;
  AKTIONEN.probeja = () => {
    const m = erlaubteZuege().find((m) => m.t === state.hand && m.to === state.probe);
    if (m) ziehe(m);
  };
  AKTIONEN.zoom = () => {
    setzeZoom(!zoomAn());
    zeichne();
  };
  AKTIONEN.probeweg = () => {
    state.probe = null;
    zeichne();
  };
  for (const q of [0, 1])
    $('s' + q).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      state.hand = +b.dataset.t;
      zeichne();
      $('s' + q)
        .querySelector('[aria-pressed=true]')
        ?.focus();
    });
  AKTIONEN.zurueck = () => {
    brichAb();
    if (state.partie.g.auf !== undefined) delete state.partie.g.auf;
    else {
      do {
        const h = state.partie.hist.pop();
        state.partie.g = h.g;
        state.partie.letzt = h.letzt;
        state.partie.weg = h.weg;
      } while (state.partie.hist.length && istBot());
      state.partie.verloren = false;
    }
    state.partie.aus = '';
    state.partie.zurueck = true;
    state.partie.erfolge = null;
    state.partie.kronen = null; // gezählt ist die Partie schon, ein zweites Mal gibt es nichts
    sichern();
    zeichne();
    weiter();
  };
  AKTIONEN.wende = zurWende;
  // Setzt die restlichen Figuren; Bot oder andere Seite setzen dazwischen mit, außer im Blind-Modus.
  AKTIONEN.rest = () => {
    verwirfRat();
    leereAuswahl();
    const p = state.partie.g.turn;
    while (engine.setzen(state.partie.g) && !(state.partie.g.blind && state.partie.g.turn !== p)) {
      merkeStellung();
      const zs = engine.zuege(state.partie.g),
        m = istBot()
          ? engine.bot(
              state.partie.g,
              Math.min(engine.STAERKE.mittel, botStaerke(state.partie.o)),
              80,
            )
          : zs[(Math.random() * zs.length) | 0];
      engine.mach(state.partie.g, m);
      state.partie.letzt = null;
    }
    if (state.partie.g.blind && state.partie.o.sp === 2)
      state.partie.decke = engine.setzen(state.partie.g) ? 'gib' : 'auf';
    state.partie.aus = '';
    spiele('setzen'); // einer für alle Figuren
    sichern();
    zeichne();
    weiter();
  };
}
