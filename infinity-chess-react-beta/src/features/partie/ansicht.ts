// Leitet aus der Partie ab, was das Spielfeld zeigt. Ändert nichts.
import { tippText } from '../../coach/text.ts';
import { tippFertig, tippKnopf, tippMarken } from '../../coach/tipp.ts';
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import {
  darfZoom,
  erlaubteZuege,
  hatZuege,
  istBot,
  istGewertet,
  mitCoach,
} from '../../state/abfragen.ts';
import { setzeZoom } from '../../state/partie.ts';
import type { Tisch } from '../../state/tisch.ts';
import type { Ausgang, Partie, Seite, Stellung, Vorlieben } from '../../state/typen.ts';
import { blickText, wer } from '../../ui/beschriftung.ts';
import type { Marken, Vorschau } from '../../ui/brett/zellen.ts';
import type { Aktionsliste, BlasenInhalt, Meldung, SeiteProps } from '../../ui/feld/typen.ts';
import { nochmal } from '../einrichten/einrichten.ts';
import { rueckblick } from '../rueckblick/analyse.ts';
import { gueltigeAuswahl, type Tischwahl } from './auswahl.ts';
import { frageAufgeben, frageRemis, kannAufgeben, kannRemis } from './beenden.ts';
import { naechsterTipp, schliesseBlase } from './coach.ts';
import { endeText, gleichText, vorschauText, zugText } from './texte.ts';
import {
  kannZurueck,
  nimmZurueck,
  setzeProbe,
  setzeRest,
  verwirfProbe,
  waehleHand,
  zurWende,
} from './tippen.ts';

const seiteVon = (x: number): Seite => (x < 0 ? 1 : 0);

// Vorschau beim Aufstellen: Brett mit der Figur darauf und alle Felder, die sie von dort angreift oder deckt
function vorschau(g: Stellung, s: number, t: number): Vorschau {
  const p = g.turn;
  const h: Stellung = { ...g, b: g.b.with(s, p ? -t : t) };
  const schlag = new Set<number>();
  const deckt = new Set<number>();
  engine.ziele(h, s, (z) => {
    const x = h.b[z];
    if (z !== s) (x && seiteVon(x) === p ? deckt : schlag).add(z);
  });
  const vorn = t === 1 ? engine.vor(h, s) : -1;
  const zieht = vorn >= 0 && !h.b[vorn] && !schlag.has(vorn);
  return { g: h, feld: s, schlag, zug: new Set(zieht ? [vorn] : []), deckt };
}

// Eigene Figuren, die der Gegner schlagen könnte
function bedrohteFelder(g: Stellung, p: Seite): Set<number> {
  const droht = new Set<number>();
  g.b.forEach((x, s) => {
    if (x && seiteVon(x) !== p)
      engine.ziele(g, s, (z) => {
        if (g.b[z] && seiteVon(g.b[z]) === p) droht.add(z);
      });
  });
  return droht;
}

// Sprechblase des Coaches, null wenn er gerade nichts sagt
function coachBlase(partie: Partie, tisch: Tisch, unterzeile: string): BlasenInhalt | null {
  const { rat, kommentar } = tisch;
  if (!mitCoach(partie)) return null;
  if (tisch.wendeSucht)
    return {
      titel: L('Ich suche den entscheidenden Zug …', 'Looking for the decisive move …'),
      knopf: 'wende',
    };
  if (rat)
    return rat.zu ? null : { ...tippText(partie.g, rat, 0), knopf: 'tipp', zu: schliesseBlase };
  if (tisch.ratSucht)
    return { titel: L('Der Coach überlegt …', 'The coach is thinking …'), knopf: 'tipp' };
  return kommentar && { ...kommentar, fuss: unterzeile, zu: schliesseBlase };
}

interface Lage {
  partie: Partie;
  tisch: Tisch;
  e: Ausgang | null;
  pv: Vorschau | null;
  vorlauf: boolean;
  weit: boolean;
}

function partieAktionen({ partie, tisch, e, pv, vorlauf, weit }: Lage): Aktionsliste {
  const { rat } = tisch;
  const setz = engine.setzen(partie.g);
  const bot = istBot(partie);
  const coach = mitCoach(partie);
  const frei = !istGewertet(partie);
  const ohneZeit = !partie.o.zeit;
  const zoom = darfZoom(partie) &&
    !e && {
      id: 'zoom' as const,
      text: weit ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out'),
      symbol: weit ? ('zoomrein' as const) : ('zoom' as const),
      tut: () => setzeZoom('zoom', !weit),
    };
  if (pv)
    return [
      zoom,
      { id: 'probeweg', text: L('Doch nicht', 'Cancel'), tut: verwirfProbe },
      { id: 'probeja', text: L('Hier setzen', 'Place here'), haupt: true, tut: setzeProbe },
    ];
  return [
    zoom,
    frei &&
      ohneZeit && {
        id: 'zurueck',
        text: L('Rückgängig', 'Undo'),
        zu: !kannZurueck(partie),
        tut: nimmZurueck,
      },
    frei &&
      setz &&
      !e && {
        id: 'rest',
        text: L('Rest zufällig', 'Place the rest'),
        zu: bot || !!partie.decke,
        tut: setzeRest,
      },
    coach &&
      !e &&
      ohneZeit &&
      partie.verloren && {
        id: 'wende',
        text: L('Zum Fehler', 'To mistake'),
        zu: bot || tisch.wendeSucht,
        tut: () => void zurWende(),
      },
    coach &&
      !e && {
        id: 'tipp',
        text: tippKnopf(rat, L('Tipp', 'Hint')),
        zu: bot || tisch.ratSucht || vorlauf || tippFertig(rat),
        tut: naechsterTipp,
      },
    e &&
      hatZuege(partie) && {
        id: 'rueckblick',
        text: L('Rückblick', 'Review'),
        tut: () => rueckblick(),
      },
    e && { id: 'nochmal', text: L('Neue Runde', 'New game'), haupt: true, tut: () => nochmal() },
    !e && {
      id: 'aufgeben',
      text: L('Aufgeben', 'Resign'),
      zu: !kannAufgeben(partie),
      tut: frageAufgeben,
    },
    !e &&
      !setz && {
        id: 'remis',
        text: L('Remis anbieten', 'Offer draw'),
        zu: !kannRemis(partie, vorlauf),
        tut: frageRemis,
      },
  ];
}

function seite(q: Seite, partie: Partie, wahl: Tischwahl, e: Ausgang | null): SeiteProps {
  const { g, o } = partie;
  const setz = engine.setzen(g);
  return {
    q,
    g,
    name: wer(o, q),
    dran: !e && g.turn === q,
    an: setz && !e && !istBot(partie) && !partie.decke && g.turn === q,
    hand: wahl.hand,
    aufHand: waehleHand,
    weg: partie.weg[q],
    gesichtVon: q ? o : undefined,
    versteckt: versteckteSeite(partie) === q,
  };
}

// Blind zu zweit: Was die andere Seite aufgestellt hat, bleibt bis zum Aufdecken verborgen
function versteckteSeite({ g, o }: Partie): Seite | null {
  return g.blind && engine.setzen(g) && o.sp === 2 ? (g.turn ? 0 : 1) : null;
}

export interface Partieansicht {
  g: Stellung; // in der Vorschau steht die Figur schon auf dem Brett
  e: Ausgang | null;
  marken: Marken;
  seiten: readonly [SeiteProps, SeiteProps];
  text: Meldung;
  vorlauf: Meldung | null; // Text des Vorlaufs
  blase: BlasenInhalt | null;
  aktionen: Aktionsliste;
}

// vorMs: Rest des Vorlaufs, hier zählt nur, ob er läuft
export function partieAnsicht(
  partie: Partie,
  tisch: Tisch,
  v: Vorlieben,
  vorlauf: boolean,
): Partieansicht {
  const { g } = partie;
  const e = engine.ende(g);
  const setz = engine.setzen(g);
  const zs = erlaubteZuege(partie, vorlauf ? 0 : null);
  const wahl = gueltigeAuswahl(partie, tisch, zs);
  const { blick, probe, auswahl, hand } = wahl;
  const schaut = blick !== null;
  const pv = probe !== null && !schaut ? vorschau(g, probe, hand) : null;
  const gezeigt = pv ? pv.g : g;
  const ziele = schaut || pv ? [] : zs.filter((m) => (setz ? m.t === hand : m.from === auswahl));
  const droht =
    v.warn && mitCoach(partie) && !e && !istBot(partie)
      ? bedrohteFelder(gezeigt, g.turn)
      : new Set<number>();
  const text = schaut
    ? blickText(g, blick)
    : pv
      ? vorschauText(pv, hand, droht.has(pv.feld))
      : e
        ? endeText(partie, e)
        : zugText(partie, hand);
  return {
    g: gezeigt,
    e,
    marken: {
      ziel: new Set(ziele.map((m) => m.to)),
      droht,
      versteckt: versteckteSeite(partie),
      blick,
      probe: pv,
      ...tippMarken(tisch.rat),
      wahl: auswahl,
      letzt: partie.letzt,
    },
    seiten: [seite(0, partie, wahl, e), seite(1, partie, wahl, e)],
    text,
    vorlauf: vorlauf ? (schaut ? text : gleichText(partie)) : null,
    blase: e || schaut || pv || vorlauf ? null : coachBlase(partie, tisch, text[1]),
    aktionen: partieAktionen({ partie, tisch, e, pv, vorlauf, weit: !!v.zoom }),
  };
}
