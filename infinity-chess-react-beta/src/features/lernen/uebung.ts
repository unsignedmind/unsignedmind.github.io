// Eine Aufgabe nach der anderen, als Lektion mit festen Schritten oder als Blicktraining ohne Ende
import { LEKTIONEN, type Lektion, type Lektionsschritt } from '../../data/lektionen.js';
import * as engine from '../../engine/index.js';
import { geheZu } from '../../router.ts';
import { pruefeDauer } from '../../stand/erfolge.ts';
import { lernstand, merkeFertig, merkeSerie } from '../../stand/lernen.ts';
import { naechsteNr } from '../../state/bewegung.ts';
import { baueLager } from '../../state/lager.ts';
import type { Stufe } from '../../state/typen.ts';
import { spiele } from '../../ui/ton.ts';

export interface Blickaufgabe extends engine.Uebung {
  readonly nr: number;
  readonly zeig: boolean; // die Lösung ist markiert
  readonly weit: boolean;
  readonly geloest: boolean;
  readonly gezeigt: boolean;
  readonly fehler: number;
  readonly falsch: { readonly s: number; readonly sperre: number | null } | null;
  readonly erfolg: Stufe | null;
  readonly pfeilNr: number;
}
export interface Uebungslauf {
  readonly lektion: Lektion | null; // null im Blicktraining
  readonly art: number;
  readonly i: number; // Schritt der Lektion, nach dem letzten ist sie geschafft
  readonly serie: number;
  readonly u: Blickaufgabe;
}

// Überlebt den Wechsel zu anderen Bildschirmen, aber nicht das Neuladen
export const uebungLager = baueLager<{ lauf: Uebungslauf | null }>(() => ({ lauf: null }));

const aendere = (f: (lauf: Uebungslauf) => Partial<Uebungslauf>) =>
  uebungLager.setze(({ lauf }) => (lauf ? { lauf: { ...lauf, ...f(lauf) } } : {}));

export const istGeschafft = ({ lektion, i }: Uebungslauf): boolean =>
  !!lektion && i === lektion.schritte.length;

export const naechsteLektion = (l: Lektion): Lektion | undefined =>
  LEKTIONEN[LEKTIONEN.indexOf(l) + 1];

function baueAufgabe(schritt: Lektionsschritt, n: number): Blickaufgabe {
  return {
    ...engine.uebung({ ...schritt, n }),
    nr: naechsteNr(),
    zeig: !!schritt.zeig,
    weit: !!schritt.weit,
    geloest: false,
    gezeigt: false,
    fehler: 0,
    falsch: null,
    erfolg: null,
    pfeilNr: 0,
  };
}

const zufallsaufgabe = (art: number): Blickaufgabe =>
  baueAufgabe(
    {
      art,
      wer: Math.random() < 0.4,
      ecke: [1, 2].includes(art) && Math.random() < 0.25,
    },
    lernstand.lies().brett,
  );

export function starteLektion(lektion: Lektion): void {
  const u = baueAufgabe(lektion.schritte[0], 5);
  uebungLager.setze({ lauf: { lektion, art: lektion.art, i: 0, serie: 0, u } });
  geheZu('uebung');
}

export function starteBlicktraining(art: number): void {
  uebungLager.setze({ lauf: { lektion: null, art, i: 0, serie: 0, u: zufallsaufgabe(art) } });
  geheZu('uebung');
}

export function tippe(s: number): void {
  const { lauf } = uebungLager.lies();
  // Nach der Lösung und neben den dunklen Figuren bewirkt ein Tipp nichts
  if (!lauf || lauf.u.geloest || lauf.u.g.b[s] >= 0) return;
  const { lektion, art, u } = lauf;
  let { serie } = lauf;
  if (s === u.loesung) {
    let erfolg: Stufe | null = null;
    spiele('richtig');
    if (!lektion && !u.fehler) {
      merkeSerie(art, ++serie);
      erfolg = pruefeDauer('blick', serie);
    }
    aendere(() => ({ serie, u: { ...u, geloest: true, falsch: null, erfolg } }));
  } else {
    const [von, nach] = u.wer ? [s, u.nach] : [u.von, s];
    const falsch = { s, sperre: engine.versperrt(u.g, von, nach) };
    spiele('falsch');
    aendere(() => ({ serie: 0, u: { ...u, falsch, fehler: u.fehler + 1 } }));
  }
}

export const zoome = (): void => aendere(({ u }) => ({ u: { ...u, weit: !u.weit } }));

export const zeigeLoesung = (): void =>
  aendere(({ u }) => ({ serie: 0, u: { ...u, geloest: true, gezeigt: true, falsch: null } }));

export const wiederhole = (): void => aendere(({ u }) => ({ u: { ...u, pfeilNr: naechsteNr() } }));

export function weiter(): void {
  const { lauf } = uebungLager.lies();
  if (!lauf) return;
  const { lektion, art } = lauf;
  if (!lektion) return aendere(() => ({ u: zufallsaufgabe(art) }));
  const i = lauf.i + 1;
  if (i < lektion.schritte.length)
    return aendere(() => ({ i, u: baueAufgabe(lektion.schritte[i], 5) }));
  merkeFertig(lektion.id);
  aendere(() => ({ i }));
}
