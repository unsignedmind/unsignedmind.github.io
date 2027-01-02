// Ablauf der Partie: Züge ausführen, danach Bot, Uhr oder Coach anstoßen
import { botStaerke } from '../../data/botelo.js';
import * as engine from '../../engine/index.js';
import { L } from '../../i18n/sprache.ts';
import { baueLauf, type Gilt } from '../../lib/lauf.ts';
import { warte } from '../../lib/zeit.ts';
import { rechne } from '../../rechner/rechner.ts';
import { archiviere } from '../../stand/archiv.ts';
import { pruefePartie } from '../../stand/erfolge.ts';
import { zaehle } from '../../stand/statistik.ts';
import { istBot } from '../../state/abfragen.ts';
import { naechsteNr, wuerfleKonfetti } from '../../state/bewegung.ts';
import { partieLager, setzePartie, sichern, vorliebenLager } from '../../state/partie.ts';
import { FELD, routeLager } from '../../state/route.ts';
import { nachZug } from '../../state/stellung.ts';
import { leereAuswahl, tischLager } from '../../state/tisch.ts';
import type { Partie, Stellung, Verlaufseintrag, Weg, Zug } from '../../state/typen.ts';
import { uhrLager } from '../../state/uhr.ts';
import { derBot, wer } from '../../ui/beschriftung.ts';
import { spiele, spieleEnde, spieleZug } from '../../ui/ton.ts';
import { bereinigeAuswahl, liesLage } from './auswahl.ts';
import { holeRat, kommentiere, verwirfRat, willKommentieren } from './coach.ts';
import { schweig, sprich } from './spruch.ts';
import { uhrAn, uhrAus, vorAus, vorbereiten } from './uhr.ts';

// Wer auf den Bot wartet, auch auf seine Antwort zum Remis
const botLauf = baueLauf();
export const merkeLauf = (): Gilt => botLauf.merke();

const lies = (): Partie => partieLager.lies().partie;

// Die Partie läuft im Hintergrund weiter, aber ohne Ton, solange ein Rätsel oder Rückblick auf dem Spielfeld ist
function stumm(): boolean {
  const { route } = routeLager.lies();
  return route !== '' && route !== 'partie' && FELD.includes(route);
}

export const eintrag = ({ g, letzt, weg }: Partie): Verlaufseintrag => ({ g, letzt, weg });

export const zufaellig = (zs: readonly Zug[]): Zug => zs[(Math.random() * zs.length) | 0];

function mitOpfer([hell, dunkel]: Weg, x: number): Weg {
  if (!x) return [hell, dunkel];
  return x > 0 ? [[...hell, x], dunkel] : [hell, [...dunkel, -x]];
}

// Blind zu zweit: Nach dem Aufstellen einer Seite wird das Gerät übergeben, nach beiden aufgedeckt
function deckeNach(vor: Stellung, g: Stellung, sp: Partie['o']['sp']): Partie['decke'] {
  if (!g.blind || sp !== 2 || !engine.setzen(vor)) return null;
  return !engine.setzen(g) ? 'auf' : g.turn !== vor.turn ? 'gib' : null;
}

const aussetzText = ({ o, g }: Partie): string =>
  o.sp === 2
    ? wer(o, g.turn) + L(' musste aussetzen', ' had to pass')
    : g.turn
      ? derBot(o) + L(' musste aussetzen', ' had to pass')
      : L('Du musstest aussetzen', 'You had to pass');

// Jede beendete Partie zählt, bringt Erfolge und kommt ins Archiv. Die Reihenfolge zählt: Erfolge brauchen die Wertung,
// das Archiv vergibt die Kennung. Läuft sie noch, ändert sich nichts.
export function schliesseAb(partie: Partie): Partie {
  const fertig = archiviere(pruefePartie(zaehle(partie)));
  const e = engine.ende(fertig.g);
  partieLager.setze({ partie: fertig });
  if (e && e.sieger >= 0 && !(fertig.o.sp === 1 && e.sieger))
    tischLager.setze({ konfetti: wuerfleKonfetti() });
  bereinigeAuswahl();
  sichern();
  return fertig;
}

// Führt den Zug aus und lässt die Partie weiterlaufen. hinweis ersetzt die Meldung dazu.
export function ziehe(m: Zug, hinweis?: string): void {
  const alt = lies();
  const { g, o } = alt;
  const kommentieren = !hinweis && willKommentieren(m);
  botLauf.brichAb();
  if (!istBot(alt)) verwirfRat(); // der Kommentar zum eigenen Zug überdauert die Antwort des Bots
  const setztAus = m.from === -2;
  tischLager.setze({
    auswahl: null,
    blick: null,
    probe: null,
    botDenkt: false,
    endeZu: false,
    konfetti: [],
    bewegung: setztAus
      ? null
      : { nr: naechsteNr(), to: m.to, d: m.from >= 0 ? engine.weglauf(g, m) : null },
  });
  if (!stumm()) spieleZug(g, m);
  const neu = nachZug(g, m);
  const decke = deckeNach(g, neu, o.sp);
  const fertig = schliesseAb({
    ...alt,
    hist: [...alt.hist, eintrag(alt)],
    g: neu,
    letzt: setztAus || decke ? null : { from: m.from, to: m.to, t: m.t },
    weg: mitOpfer(alt.weg, m.to >= 0 ? g.b[m.to] : 0),
    aus: setztAus ? aussetzText(alt) : (hinweis ?? (o.sp === 2 || !g.turn ? '' : alt.aus)),
    ...(decke && { decke }),
  });
  const e = engine.ende(fertig.g);
  if (e && !stumm()) spieleEnde(e, o.sp === 1, true);
  sprich();
  // Vor weiter(), damit der Kommentar gerechnet ist, bevor der Bot antwortet
  if (kommentieren && !e) void kommentiere(g, m);
  weiter();
}

// Stößt an, was in der aktuellen Stellung als Nächstes passieren muss
export function weiter(): void {
  const partie = lies();
  const { g, o } = partie;
  if (engine.ende(g) || partie.decke) return uhrAus();
  if (o.zeit && !partie.bereit && !engine.setzen(g)) {
    uhrAus();
    if (uhrLager.lies().vorMs === null) vorbereiten(beginneNachVorbereitung);
    return;
  }
  if (istBot(partie)) {
    uhrAus();
    if (!tischLager.lies().botDenkt) void lassBotZiehen(partie);
    return;
  }
  const zs = engine.zuege(g);
  if (zs.length === 1 && zs[0].from === -2) return void setzeAus(zs[0]);
  uhrAn(zieheZufaellig);
  if (vorliebenLager.lies().v.coach) void holeRat();
}

async function setzeAus(m: Zug): Promise<void> {
  const gilt = botLauf.beginne();
  await warte(700);
  if (gilt()) ziehe(m);
}

// Verdeckt stellt der Bot alles am Stück auf
function setzeVerdeckt(zuege: readonly Zug[]): void {
  let partie = lies();
  for (const m of zuege)
    partie = { ...partie, hist: [...partie.hist, eintrag(partie)], g: nachZug(partie.g, m) };
  partieLager.setze({
    partie: { ...partie, letzt: null, aus: L('Aufgedeckt!', 'Revealed!') },
  });
  tischLager.setze({ bewegung: null });
  bereinigeAuswahl();
  if (!stumm()) spiele('setzen'); // einer für alle Figuren
  sichern();
  weiter();
}

// Fällt der Rechner aus, geht es mit zufälligen Zügen weiter
function ersatzzuege(g: Stellung, blind: boolean): Zug[] {
  const zuege: Zug[] = [];
  for (let h = g; h === g || (blind && h.turn === g.turn && engine.setzen(h));) {
    const m = zufaellig(engine.zuege(h));
    zuege.push(m);
    h = nachZug(h, m);
  }
  return zuege;
}

async function lassBotZiehen({ g, o }: Partie): Promise<void> {
  const gilt = botLauf.beginne();
  tischLager.setze({ botDenkt: true });
  const seit = Date.now();
  const blind = g.blind && engine.setzen(g);
  const staerke = botStaerke(o);
  const suche = blind ? rechne('verdeckt', g, staerke) : rechne('bot', g, staerke).then((m) => [m]);
  const zuege = await suche.catch(() => ersatzzuege(g, blind));
  await warte(Math.max(0, 550 - (Date.now() - seit)));
  if (!gilt()) return;
  tischLager.setze({ botDenkt: false });
  if (blind) setzeVerdeckt(zuege);
  else ziehe(zuege[0]);
}

function beginneNachVorbereitung(): void {
  setzePartie({ bereit: true });
  tischLager.setze({ blick: null });
  sichern();
  weiter();
}

// Zeit abgelaufen: die Vorschau wird gesetzt, sonst entscheidet der Zufall
function zieheZufaellig(): void {
  const { partie, zs, wahl } = liesLage();
  const vorschau = wahl.probe !== null && zs.find((m) => m.t === wahl.hand && m.to === wahl.probe);
  if (vorschau)
    return ziehe(
      vorschau,
      L('Zeit abgelaufen, deine Vorschau wurde gesetzt', "Time's up, your preview was placed"),
    );
  if (!zs.length) return;
  const setz = engine.setzen(partie.g);
  ziehe(
    zufaellig(zs),
    L(
      `Zeit abgelaufen, der Zufall hat ${partie.o.sp === 1 ? 'für dich ' : ''}${setz ? 'gesetzt' : 'gezogen'}`,
      `Time's up, ${setz ? 'a random piece was placed' : 'a random move was played'}`,
    ),
  );
}

// Hält Bot, Uhr und Coach an, bevor eine andere Stellung an die Stelle der jetzigen tritt
export function brichAb(): void {
  botLauf.brichAb();
  schweig();
  vorAus();
  uhrAus();
  verwirfRat();
  leereAuswahl();
  tischLager.setze({ botDenkt: false, endeZu: false, konfetti: [] });
}
