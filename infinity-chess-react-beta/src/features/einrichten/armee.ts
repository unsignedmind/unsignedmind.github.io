// Einkauf im Armee-Modus
import { botStaerke } from '../../data/botelo.js';
import * as engine from '../../engine/index.js';
import { geheZu } from '../../router.ts';
import { baueLager } from '../../state/lager.ts';
import { setzeVorlieben, vorliebenLager } from '../../state/partie.ts';
import type { Einstellung, Hand, Seite } from '../../state/typen.ts';
import { neuesSpiel } from '../partie/neu.ts';
import { nachRueckfrage } from '../partie/rueckfrage.ts';

export interface Einkauf {
  readonly o: Einstellung;
  readonly q: Seite; // wer gerade einkauft
  readonly fertig: readonly Hand[]; // Armeen, die schon stehen
  readonly h: Hand;
  readonly geld: number;
  readonly danach?: (h: Hand) => void; // online: bekommt die Armee, statt dass eine Partie beginnt
}
export const einkaufLager = baueLager(() => ({ einkauf: null as Einkauf | null }));

const MINDESTENS = 3;

// Wer nicht zuerst zieht, bekommt einen Ausgleich
const budget = ({ n, start }: Einstellung, q: Seite): number =>
  engine.BUDGET[n] + (q !== start ? engine.KOMP.armee[n] : 0);

export const preis = (h: Hand): number => h.reduce((s, x, t) => s + x * engine.PREIS[t], 0);

// Was beim Stand des Einkaufs noch geht
export function kassenstand({ o, h, geld }: Einkauf) {
  const frei = geld - preis(h);
  const figuren = engine.rest(h);
  const max = engine.MAXFIG[o.n];
  return {
    frei,
    figuren,
    max,
    genug: figuren >= MINDESTENS,
    voll: figuren >= max,
    darfKaufen: (t: number): boolean => frei >= engine.PREIS[t] && figuren < max,
  };
}

// Beginnt mit dem letzten Einkauf auf diesem Brett, sonst mit dem üblichen Satz
export function beginneEinkauf(
  o: Einstellung,
  q: Seite = 0,
  fertig: readonly Hand[] = [],
  danach?: Einkauf['danach'],
): void {
  const geld = budget(o, q);
  const alt = vorliebenLager.lies().v.armeen?.[o.n + '-' + q];
  const satz = engine.SATZ[o.n];
  const h = Array.isArray(alt) && alt.length === satz.length && preis(alt) <= geld ? alt : satz;
  einkaufLager.setze({ einkauf: { o, q, fertig, h, geld, danach } });
  geheZu('armee');
  scrollTo(0, 0);
}

const setzeHand = (neu: (e: Einkauf) => Hand): void =>
  einkaufLager.setze(({ einkauf }) => ({ einkauf: einkauf && { ...einkauf, h: neu(einkauf) } }));

export const aendereAnzahl = (t: number, um: 1 | -1): void =>
  setzeHand(({ h }) => h.map((x, i) => (i === t ? x + um : x)));

export const waehleZufaelligeArmee = (): void =>
  setzeHand(({ o, geld }) => engine.armee(o.n, geld, 2));

// Fragt vorher nach, wenn dadurch eine laufende Partie verloren geht
export const beginnePartie = (o: Einstellung, armeen?: readonly Hand[]): void =>
  nachRueckfrage(() => {
    einkaufLager.setze({ einkauf: null });
    neuesSpiel(o, armeen);
  });

// Zu zweit kauft danach die andere Seite ein, sonst beginnt die Partie
export function schliesseEinkaufAb(): void {
  const { einkauf } = einkaufLager.lies();
  if (!einkauf) return;
  const { o, q, h } = einkauf;
  setzeVorlieben({ armeen: { ...vorliebenLager.lies().v.armeen, [o.n + '-' + q]: h } });
  if (einkauf.danach) {
    einkaufLager.setze({ einkauf: null });
    return einkauf.danach(h);
  }
  const fertig = [...einkauf.fertig, h];
  if (!q && o.sp === 2) return beginneEinkauf(o, 1, fertig);
  if (!q) fertig.push(engine.armee(o.n, budget(o, 1), botStaerke(o)));
  beginnePartie(o, fertig);
}
