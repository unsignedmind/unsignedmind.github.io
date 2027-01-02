// Was der Spieler am Brett tut: aufstellen, auswählen, ziehen
import * as engine from '../../engine/index.js';
import { waehleFigur } from '../../state/auswahl.ts';
import { naechsteNr } from '../../state/bewegung.ts';
import { onlineLager, type Onlinepartie } from '../../state/online.ts';
import { nachZug } from '../../state/stellung.ts';
import type { Stellung, Zug } from '../../state/typen.ts';
import { spiele, spieleZug } from '../../ui/ton.ts';
import { reicheEin } from './ablauf.ts';
import { dieSitzung, merkeRest, zeichneNeu } from './akten.ts';
import { aufstellungText } from './aufbau.ts';
import { pflege, ziehe, zufaellig } from './pflege.ts';
import { onlinetischLager } from './tisch.ts';

export const dieOffene = (): Onlinepartie | undefined => {
  const { offen, laufend } = onlineLager.lies();
  return offen ? laufend[offen] : undefined;
};

// Blind: Die eigene Aufstellung ist noch nicht fertig. Das geht auch, bevor jemand beigetreten ist.
export const stelltVerdecktAuf = (p: Onlinepartie): boolean =>
  p.netz.kopf.art === 'blind' &&
  !p.fehler &&
  (p.phase === 'verdeckt' || p.phase === 'wartet') &&
  !p.netz.bereit?.[p.ich] &&
  !p.ausstehend;

export const erlaubteZuege = (p: Onlinepartie): Zug[] =>
  p.partie && (stelltVerdecktAuf(p) || (p.dran && (p.phase === 'setzen' || p.phase === 'spiel')))
    ? engine.zuege(p.partie.g)
    : [];

// Die gewählte Figurenart, oder die nächstbeste, wenn es davon keine mehr gibt
export const gueltigeHand = (g: Stellung, hand: number): number =>
  g.hand[0][hand] ? hand : ([4, 3, 2, 5, 1].find((t) => g.hand[0][t]) ?? 0);

// Verdeckt Aufgestelltes bleibt auf dem Gerät, bis die letzte Figur steht
function merkeEntwurf(p: Onlinepartie, g: Stellung): void {
  const a = dieSitzung()?.akten.get(p.pid);
  if (!a) return;
  if (!engine.rest(g.hand[0])) return reicheEin(p.pid, aufstellungText(g, p.ich));
  a.entwurf = g;
  zeichneNeu(a);
}

export function tippe(s: number): void {
  const p = dieOffene();
  if (!p?.partie) return;
  const { g } = p.partie;
  const zs = erlaubteZuege(p);
  if (!zs.length) return;
  const { auswahl, hand } = onlinetischLager.lies();
  if (engine.setzen(g)) {
    const t = gueltigeHand(g, hand);
    const m = zs.find((z) => z.t === t && z.to === s);
    if (!m) return;
    if (!stelltVerdecktAuf(p)) return ziehe(p.pid, m);
    spieleZug(g, m);
    onlinetischLager.setze({ bewegung: { nr: naechsteNr(), to: s, d: null } });
    return merkeEntwurf(p, nachZug(g, m));
  }
  const figur = waehleFigur(auswahl, g, s, zs);
  if (figur.zug) ziehe(p.pid, figur.zug);
  else onlinetischLager.setze({ auswahl: figur.auswahl });
}

export const waehleHand = (t: number): void => onlinetischLager.setze({ hand: t });

// Verdeckt geht es auf einmal, sonst setzt der Gegner dazwischen und pflege.ts bei jedem eigenen Zug
export function setzeRest(): void {
  const p = dieOffene();
  const a = p && dieSitzung()?.akten.get(p.pid);
  if (!p?.partie || !a) return;
  if (stelltVerdecktAuf(p)) {
    let { g } = p.partie;
    while (engine.rest(g.hand[0])) g = nachZug(g, zufaellig(engine.zuege(g)));
    onlinetischLager.setze({ bewegung: null });
    spiele('setzen'); // einer für alle Figuren
    return merkeEntwurf(p, g);
  }
  merkeRest(p.pid, true);
  pflege(a);
}
