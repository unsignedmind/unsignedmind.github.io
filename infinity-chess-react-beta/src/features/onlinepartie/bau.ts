// Baut aus dem, was in der Datenbank steht, die Partie auf dem Bildschirm und prüft sie mit der Engine. Reine Funktionen.
// Nachgespielt wird in Sicht der Datenbank, das Ergebnis ist gespiegelt: Die eigene Seite ist immer 0.
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import {
  anspruchAb,
  istVerdeckt,
  kannProtokoll,
  liesZug,
  standNach,
  uhrEnde,
  zaehlt,
} from '../../online/protokoll.ts';
import { andere, spiegleStellung, spiegleZug } from '../../online/spiegel.ts';
import type { Gegner, Kopf, Netzpartie, Onlinepartie, Phase, Stand } from '../../state/online.ts';
import { aufgegeben, nachZug, remisVereinbart } from '../../state/stellung.ts';
import type {
  Einstellung,
  Partie,
  Seite,
  Stellung,
  Verlaufseintrag,
  Zug,
} from '../../state/typen.ts';
import { anfang, halbesBrett, istAufbauErlaubt, istKopfErlaubt, type Aufbauten } from './aufbau.ts';

// ---- Verlauf

interface Verlauf {
  readonly jetzt: Verlaufseintrag; // nach dem letzten erlaubten Zug
  readonly hist: readonly Verlaufseintrag[];
  readonly regelwidrig: boolean;
}

function spieleZug({ g, weg }: Verlaufseintrag, m: Zug): Verlaufseintrag {
  const opfer = m.to >= 0 ? g.b[m.to] : 0;
  return {
    g: nachZug(g, m),
    letzt: m.from === -2 ? null : { from: m.from, to: m.to, t: m.t },
    weg: [opfer > 0 ? [...weg[0], opfer] : weg[0], opfer < 0 ? [...weg[1], -opfer] : weg[1]],
  };
}

function spieleNach(g: Stellung, zuege: readonly string[]): Verlauf {
  let jetzt: Verlaufseintrag = { g, letzt: null, weg: [[], []] };
  const hist: Verlaufseintrag[] = [];
  for (const text of zuege) {
    const m = engine.ende(jetzt.g) ? null : liesZug(text, engine.zuege(jetzt.g));
    if (!m) return { jetzt, hist, regelwidrig: true };
    hist.push(jetzt);
    jetzt = spieleZug(jetzt, m);
  }
  return { jetzt, hist, regelwidrig: false };
}

const spiegle = ({ g, letzt, weg }: Verlaufseintrag): Verlaufseintrag => ({
  g: spiegleStellung(g),
  letzt: letzt && spiegleZug(g.f.n, letzt),
  weg: [weg[1], weg[0]],
});

// Engine und Datenbank müssen sich einig sein, wer dran ist und was noch zu setzen ist
const passtStand = ({ g }: Verlaufseintrag, s: Stand): boolean =>
  g.turn === s.dran && engine.rest(g.hand[0]) === s.h0 && engine.rest(g.hand[1]) === s.h1;

// ---- Partie

export const gegnername = (g: Gegner | null): string =>
  g ? (g.name ?? L('Gelöschter Spieler', 'Deleted player')) : L('Gegner', 'Opponent');

// Von der Datenbank in die App und zurück
export const sichtSeite = (p: Seite, ich: Seite): Seite => (ich ? andere(p) : p);

export function einstellung(
  kopf: Kopf,
  ich: Seite,
  pid: string,
  gegner: Gegner | null,
): Einstellung {
  const { art, n, zeit, zoom } = kopf;
  const online = {
    pid,
    gegner: gegnername(gegner),
    ...(gegner && gegner.elo !== null && { elo: gegner.elo }),
  };
  return { sp: 3, art, n, start: sichtSeite(kopf.start, ich), zeit, hilfe: false, zoom, online };
}

const aussetzText = (partie: Partie): string =>
  partie.hist.at(-1)?.g.turn
    ? (partie.o.online?.gegner ?? '') + L(' musste aussetzen', ' had to pass')
    : L('Du musstest aussetzen', 'You had to pass');

// Trägt ein, was im Ergebnis steht und nicht in der Stellung
function mitErgebnis(partie: Partie, { ergebnis: e }: Netzpartie, ich: Seite): Partie {
  if (!e) return partie;
  const { wertung: w, grund, sieger } = e;
  const vor = w ? (ich ? w.v1 : w.v0) : 0;
  const { g, o } = partie;
  return {
    ...partie,
    g:
      grund === 'einigung'
        ? remisVereinbart(g)
        : (grund === 'aufgabe' || grund === 'zeit') && sieger >= 0
          ? aufgegeben(g, sieger === ich ? 1 : 0)
          : g,
    o: {
      ...o,
      ...(w && { gewertet: true }),
      online: o.online && {
        ...o.online,
        ...(w && { elo: ich ? w.v0 : w.v1 }),
        ...(grund === 'zeit' && { zeit: true }),
      },
    },
    wertung: w ? { vor, nach: vor + (ich ? -w.d : w.d) } : null,
  };
}

export interface Zutaten {
  readonly pid: string;
  readonly uid: string;
  readonly netz: Netzpartie;
  readonly gegner: Gegner | null;
  readonly aufbau: Aufbauten; // soweit geladen
  readonly entwurf: Stellung | null; // blind: eigene Aufstellung, solange sie entsteht, schon gespiegelt
  readonly eingereicht: boolean; // Armee oder Aufstellung ist abgeschickt, auch wenn sie noch nicht angekommen ist
  readonly zug: { readonly n: number; readonly zug: string } | null; // eigener, noch nicht bestätigter
  readonly jetzt: number; // Serverzeit
}

// Gehört der aufgehobene Zug noch an seinen Platz?
export const passtZug = (netz: Netzpartie, ich: Seite, zug: { readonly n: number }): boolean =>
  !netz.ergebnis &&
  !netz.behauptung &&
  netz.zuege.length === zug.n &&
  netz.stand?.n === zug.n &&
  netz.stand.dran === ich;

function phaseVon(
  { kopf, gast, bereit, behauptung, ergebnis }: Netzpartie,
  ich: Seite,
  stand: Stand | undefined,
  zuEnde: boolean,
  eingereicht: boolean,
): Phase {
  if (ergebnis) return 'ende';
  if (!gast) return 'wartet';
  if (!stand) {
    if (!istVerdeckt(kopf.art) || bereit?.[ich] || eingereicht) return 'gegnerbaut';
    return kopf.art === 'armee' ? 'einkauf' : 'verdeckt';
  }
  if (behauptung || zuEnde) return 'behauptet';
  return stand.h0 + stand.h1 > 0 ? 'setzen' : 'spiel';
}

export const meineSeite = (netz: Netzpartie, uid: string): Seite => (netz.kopf.von === uid ? 0 : 1);

export function baue({ pid, uid, netz, gegner, ...z }: Zutaten): Onlinepartie {
  const { kopf, behauptung: b } = netz;
  const ich = meineSeite(netz, uid);
  const er = andere(ich);
  const version = !kannProtokoll(kopf.v);
  const o = einstellung(kopf, ich, pid, gegner);

  let regelwidrig = !istKopfErlaubt(kopf);
  let { stand } = netz;
  let unterwegs = false; // der eigene Zug steht schon auf dem Brett, aber noch nicht in der Datenbank
  let partie: Partie | null = null;
  let zuEnde = false;

  if (!regelwidrig && stand) {
    const a = anfang(kopf, z.aufbau);
    if (a === null) regelwidrig = true;
    else if (a !== 'fehlt') {
      let v = spieleNach(a, netz.zuege);
      const e = engine.ende(v.jetzt.g);
      regelwidrig ||= v.regelwidrig || !passtStand(v.jetzt, stand);
      // Steht die Partie am Ende, muss der letzte Zug genau das gesagt haben, und sonst darf er es nicht
      if (!netz.ergebnis)
        regelwidrig ||= e ? b?.sieger !== e.sieger || b.grund !== e.grund : b !== undefined;
      if (!regelwidrig && z.zug && passtZug(netz, ich, z.zug)) {
        const mit = spieleNach(a, [...netz.zuege, z.zug.zug]);
        if (!mit.regelwidrig) {
          v = mit;
          unterwegs = true;
          stand = standNach(stand, kopf.start, z.jetzt);
        }
      }
      zuEnde = !!engine.ende(v.jetzt.g);
      const sicht = (x: Verlaufseintrag) => (ich ? spiegle(x) : x);
      const roh: Partie = { ...sicht(v.jetzt), o, hist: v.hist.map(sicht), da: true };
      const ausgesetzt = roh.hist.length > 0 && !roh.letzt;
      partie = mitErgebnis(ausgesetzt ? { ...roh, aus: aussetzText(roh) } : roh, netz, ich);
    }
  } else if (!regelwidrig && istVerdeckt(kopf.art)) {
    // Auch das Verdeckte des Gegners muss stimmen, bevor es auf dem Brett steht
    const fremd = z.aufbau[er];
    regelwidrig = !!fremd && !istAufbauErlaubt(kopf, er, fremd);
    if (kopf.art === 'blind') {
      const halb = halbesBrett(kopf, ich, z.aufbau[ich]);
      const g = (!z.aufbau[ich] && z.entwurf) || (ich ? spiegleStellung(halb) : halb);
      partie = { g, o, hist: [], letzt: null, weg: [[], []], da: true };
    }
  }

  const phase = phaseVon(netz, ich, stand, zuEnde, z.eingereicht);
  const frei = !version && !regelwidrig;
  const spielt = (phase === 'setzen' || phase === 'spiel') && !unterwegs ? stand : undefined;
  const baut = phase === 'einkauf' || phase === 'verdeckt';
  const frisch = phase === 'spiel' && !!netz.zuege.at(-1)?.includes('@');
  return {
    pid,
    ich,
    netz,
    gegner,
    phase,
    partie,
    dran: frei && (baut || (!!partie && spielt?.dran === ich)),
    uhrEnde: frei && spielt ? uhrEnde(kopf, spielt, frisch) : null,
    anspruchAb:
      frei && spielt && zaehlt(spielt) && spielt.dran === er ? anspruchAb(kopf, spielt) : null,
    ausstehend: unterwegs || (z.eingereicht && !netz.bereit?.[ich]),
    fehler: version ? 'version' : regelwidrig ? 'regelwidrig' : null,
  };
}
