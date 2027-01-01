// Was der Spieler während der Partie am Brett und mit den Knöpfen darunter tut
import { botStaerke } from '../../data/botelo.js';
import * as engine from '../../engine/index.js';
import { istBot, mitCoach } from '../../state/abfragen.ts';
import { betrachteGegner, waehleFigur } from '../../state/auswahl.ts';
import { naechsteNr } from '../../state/bewegung.ts';
import { partieLager, setzePartie, setzeVorlieben, sichern } from '../../state/partie.ts';
import { nachZug, ohneAufgabe } from '../../state/stellung.ts';
import { leereAuswahl, tischLager } from '../../state/tisch.ts';
import type { Partie, Stellung } from '../../state/typen.ts';
import { spiele } from '../../ui/ton.ts';
import { brichAb, eintrag, weiter, ziehe, zufaellig } from './ablauf.ts';
import { bereinigeAuswahl, liesLage } from './auswahl.ts';
import { holeRat, verwirfRat, wendeGesucht } from './coach.ts';
import { schweig } from './spruch.ts';

// Tipp auf ein Feld: aufstellen, auswählen, ziehen oder mit Coach eine Figur ansehen
export function tippePartie(s: number): void {
  const { partie, zs, tisch, wahl } = liesLage();
  const { g } = partie;
  const setz = engine.setzen(g);
  const coach = mitCoach(partie);
  let { auswahl } = wahl;
  if (coach) {
    const blick = betrachteGegner(wahl, g, s, zs, { setz, rat: tisch.rat });
    tischLager.setze(blick.wahl);
    if (blick.fertig) return;
    auswahl = blick.wahl.auswahl;
  }
  if (!zs.length) return;
  if (setz) {
    const m = zs.find((m) => m.t === wahl.hand && m.to === s);
    if (!m) return;
    if (!coach || wahl.probe === s) return ziehe(m);
    return tischLager.setze({ probe: s, bewegung: { nr: naechsteNr(), to: s, d: null } });
  }
  const figur = waehleFigur(auswahl, g, s, zs);
  if (figur.zug) ziehe(figur.zug);
  else tischLager.setze({ auswahl: figur.auswahl });
}

// Figurenart, die als Nächstes gesetzt wird
export function waehleHand(t: number): void {
  tischLager.setze({ hand: t });
  bereinigeAuswahl();
}

export const verwirfProbe = (): void => tischLager.setze({ probe: null, bewegung: null });

export function setzeProbe(): void {
  const { zs, wahl } = liesLage();
  const m = zs.find((m) => m.t === wahl.hand && m.to === wahl.probe);
  if (m) ziehe(m);
}

// Gibt es einen eigenen Zug zum Zurücknehmen? Verdeckt Aufgestelltes bleibt nach dem Aufdecken stehen.
export function kannZurueck({ o, g, decke, hist }: Partie): boolean {
  if (o.zeit || decke || !hist.length) return false;
  if (g.auf !== undefined) return true; // nimmt nur Aufgabe oder Einigung zurück
  const h = (o.sp === 1 ? hist.findLast((x) => x.g.turn === 0) : hist.at(-1))?.g;
  if (!h) return false;
  return !(h.blind && engine.setzen(h)) || (engine.setzen(g) && h.turn === g.turn);
}

// Bis vor den letzten eigenen Zug, gegen den Bot also meist zwei Züge
function ohneLetztenZug(partie: Partie): Partie {
  let neu = partie;
  do neu = { ...neu, ...neu.hist.at(-1), hist: neu.hist.slice(0, -1) };
  while (neu.hist.length && istBot(neu));
  return { ...neu, verloren: false };
}

export function nimmZurueck(): void {
  const { partie } = partieLager.lies();
  if (!kannZurueck(partie)) return;
  brichAb();
  partieLager.setze({
    partie: {
      ...(partie.g.auf === undefined
        ? ohneLetztenZug(partie)
        : { ...partie, g: ohneAufgabe(partie.g) }),
      aus: '',
      zurueck: true,
      erfolge: null,
      kronen: null, // gezählt ist die Partie schon, ein zweites Mal gibt es nichts
    },
  });
  bereinigeAuswahl();
  sichern();
  weiter();
}

// Setzt die restlichen Figuren. Bot oder andere Seite setzen dazwischen mit, außer im Blind-Modus.
export function setzeRest(): void {
  let { partie } = partieLager.lies();
  const { turn, blind } = partie.g;
  const { sp } = partie.o;
  if (!engine.setzen(partie.g) || istBot(partie) || partie.decke) return;
  verwirfRat();
  leereAuswahl();
  const offen = (g: Stellung) => engine.setzen(g) && !(blind && g.turn !== turn);
  while (offen(partie.g)) {
    const { g } = partie;
    // Die Suche zieht auf der Stellung, deshalb eine Kopie
    const m = istBot(partie)
      ? engine.bot(engine.kopie(g), Math.min(engine.STAERKE.mittel, botStaerke(partie.o)), 80)
      : zufaellig(engine.zuege(g));
    partie = { ...partie, hist: [...partie.hist, eintrag(partie)], g: nachZug(g, m), letzt: null };
  }
  const uebergabe =
    blind && sp === 2 && ({ decke: engine.setzen(partie.g) ? 'gib' : 'auf' } as const);
  partieLager.setze({ partie: { ...partie, ...uebergabe, aus: '' } });
  bereinigeAuswahl();
  spiele('setzen'); // einer für alle Figuren
  sichern();
  weiter();
}

// Blind zu zweit: Das Gerät ist übergeben, oder alle stehen und es wird aufgedeckt
export function deckeAuf(): void {
  const { decke } = partieLager.lies().partie;
  if (!decke) return;
  setzePartie({ decke: null });
  if (decke === 'auf') spiele('setzen');
  sichern();
  weiter();
}

export const blendeEndeAus = (): void => tischLager.setze({ endeZu: true });

// Zurück zum eigenen Zug, vor dem die Partie noch offen war
export async function zurWende(): Promise<void> {
  const ziel = await wendeGesucht();
  if (!ziel) return;
  const { partie } = partieLager.lies();
  const stand = partie.hist.at(ziel.i);
  if (!stand) return;
  brichAb();
  partieLager.setze({
    partie: {
      ...partie,
      ...stand,
      hist: partie.hist.slice(0, ziel.i),
      aus: '',
      verloren: false,
    },
  });
  tischLager.setze({ kommentar: ziel.text });
  bereinigeAuswahl();
  sichern();
  weiter();
}

// Dialog „Optionen“
export function schalteCoach(an: boolean): void {
  setzeVorlieben({ coach: an });
  sichern();
  const { rat } = tischLager.lies();
  if (!an) verwirfRat();
  else if (rat) tischLager.setze({ rat: { ...rat, zu: false, stufe: Math.max(2, rat.stufe) } });
  else void holeRat();
}

export function schalte(was: 'warn' | 'koord', an: boolean): void {
  setzeVorlieben({ [was]: an });
  sichern();
}

export function schalteSprueche(an: boolean): void {
  setzeVorlieben({ sprueche: an });
  if (!an) schweig();
  sichern();
}
