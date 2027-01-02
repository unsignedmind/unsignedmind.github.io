// Leitet aus der Online-Partie ab, was das Spielfeld zeigt. Ändert nichts.
import * as engine from '../../engine/index.js';
import { DU, L } from '../../i18n/sprache.ts';
import { darfZoom, hatZuege } from '../../state/abfragen.ts';
import type { Onlinepartie } from '../../state/online.ts';
import { setzeZoom } from '../../state/partie.ts';
import type { Seite, Stellung } from '../../state/typen.ts';
import type { Marken } from '../../ui/brett/zellen.ts';
import type { Aktionsliste, Meldung, SeiteProps } from '../../ui/feld/typen.ts';
import { rueckblick } from '../rueckblick/analyse.ts';
import { baueAuf } from './ablauf.ts';
import { gegnername } from './bau.ts';
import {
  beendeOhneWertung,
  frageAbbrechen,
  frageAnspruch,
  frageAufgeben,
  frageRemis,
  hatRemisangebot,
  kannAbbrechen,
  kannAufgeben,
  kannBeanspruchen,
  kannBestreiten,
  kannRemisBieten,
  lehneRemisAb,
  nimmRemisAn,
} from './beenden.ts';
import { meldungVon, type Umstaende } from './texte.ts';
import { erlaubteZuege, gueltigeHand, setzeRest, stelltVerdecktAuf, waehleHand } from './tippen.ts';

const leeresFeld = (n: number): Stellung =>
  engine.stellung(engine.feld(n), Array<number>(n * n).fill(0));

interface Lage extends Umstaende {
  readonly weit: boolean; // rausgezoomt
}
interface Onlineansicht {
  readonly g: Stellung;
  readonly marken: Marken;
  readonly seiten: readonly [SeiteProps, SeiteProps];
  readonly meldung: Meldung;
  readonly aktionen: Aktionsliste;
  readonly zoomt: boolean;
  readonly davor: 'ende' | 'getrennt' | null; // über dem Brett
}

function aktionenVon(p: Onlinepartie, u: Lage, zoomt: boolean): Aktionsliste {
  const { partie, phase } = p;
  const ohne = !u.verbunden;
  const angebot = hatRemisangebot(p);
  const setzt = stelltVerdecktAuf(p) || (phase === 'setzen' && !p.fehler);
  if (phase === 'ende')
    return [
      partie &&
        engine.ende(partie.g) &&
        hatZuege(partie) && {
          id: 'rueckblick',
          text: L('Rückblick', 'Review'),
          tut: () => void rueckblick(partie, p.netz.ergebnis?.am),
        },
    ];
  return [
    zoomt && {
      id: 'zoom',
      text: u.weit ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out'),
      symbol: u.weit ? 'zoomrein' : 'zoom',
      tut: () => setzeZoom('zoom', !u.weit),
    },
    phase === 'einkauf' &&
      !p.fehler && {
        id: 'probeja',
        text: L('Armee wählen', 'Choose army'),
        haupt: true,
        tut: () => baueAuf(p.pid),
      },
    setzt && {
      id: 'rest',
      text: L('Rest zufällig', 'Place the rest'),
      zu: u.rest || !partie || !engine.rest(partie.g.hand[0]),
      tut: setzeRest,
    },
    angebot && {
      id: 'annehmen',
      text: L('Remis annehmen', 'Accept draw'),
      zu: ohne,
      tut: nimmRemisAn,
    },
    angebot && { id: 'ablehnen', text: L('Ablehnen', 'Decline'), zu: ohne, tut: lehneRemisAb },
    kannBeanspruchen(p, u.jetzt) && {
      id: 'anspruch',
      text: L('Sieg beanspruchen', 'Claim win'),
      haupt: true,
      zu: ohne,
      tut: frageAnspruch,
    },
    phase === 'spiel' &&
      kannAufgeben(p) &&
      !angebot && {
        id: 'remis',
        text: L('Remis anbieten', 'Offer draw'),
        zu: ohne || !kannRemisBieten(p),
        tut: frageRemis,
      },
    kannAufgeben(p) && {
      id: 'aufgeben',
      text: L('Aufgeben', 'Resign'),
      zu: ohne,
      tut: frageAufgeben,
    },
    kannAbbrechen(p) && {
      id: 'abbrechen',
      text: L('Abbrechen', 'Cancel game'),
      zu: ohne,
      tut: frageAbbrechen,
    },
    kannBestreiten(p) && {
      id: 'abbrechen',
      text: L('Ohne Wertung beenden', 'End unrated'),
      haupt: true,
      zu: ohne,
      tut: beendeOhneWertung,
    },
  ];
}

export function onlineAnsicht(
  p: Onlinepartie,
  tisch: { auswahl: number | null; hand: number; endeZu: boolean },
  u: Lage,
): Onlineansicht {
  const { partie, phase, netz } = p;
  const g = partie?.g ?? leeresFeld(netz.kopf.n);
  const zs = erlaubteZuege(p);
  const setzt = engine.setzen(g);
  const hand = setzt ? gueltigeHand(g, tisch.hand) : 0;
  const auswahl = zs.some((m) => m.from >= 0 && m.from === tisch.auswahl) ? tisch.auswahl : null;
  const ziele = zs.filter((m) => (setzt ? m.t === hand : m.from === auswahl));
  const laeuft = phase === 'setzen' || phase === 'spiel';
  // Blind: Der Gegner steht bereit und hat nichts mehr auf der Hand
  const verdeckt = netz.kopf.art === 'blind' && !netz.stand && !!netz.bereit?.[p.ich ? 0 : 1];
  const seite = (q: Seite): SeiteProps => ({
    q,
    g: q && verdeckt ? { ...g, hand: [g.hand[0], engine.leereHaende()[1]] } : g,
    name: q ? gegnername(p.gegner) : DU,
    dran: laeuft ? !!partie && g.turn === q : q ? phase === 'gegnerbaut' : p.dran,
    an: !q && setzt && zs.length > 0,
    hand,
    aufHand: waehleHand,
    weg: partie?.weg[q] ?? [],
    versteckt: !!q && verdeckt,
  });
  const zoomt = !!partie && darfZoom(partie);
  return {
    g,
    marken: { ziel: new Set(ziele.map((m) => m.to)), wahl: auswahl, letzt: partie?.letzt },
    seiten: [seite(0), seite(1)],
    meldung: meldungVon(p, hand, u),
    aktionen: aktionenVon(p, u, zoomt),
    zoomt,
    // Wer am Zug ist, darf auch ohne Netz ziehen
    davor:
      phase === 'ende'
        ? tisch.endeZu
          ? null
          : 'ende'
        : u.getrennt && !zs.length && !p.fehler
          ? 'getrennt'
          : null,
  };
}
