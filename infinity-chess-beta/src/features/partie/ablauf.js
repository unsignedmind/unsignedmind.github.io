// Ablauf der Partie: Züge ausführen, danach Bot, Uhr oder Coach anstoßen
import { warte } from '../../lib/zeit.js';
import * as engine from '../../engine/index.js';
import { rechne } from '../../engine/rechner.js';
import { botStaerke } from '../../data/botelo.js';
import { L } from '../../i18n/sprache.js';
import { erlaubteZuege, istBot, leereAuswahl, sichern, state } from '../../state/zustand.js';
import { zeichne } from '../../ui/ansicht.js';
import { derBot, wer } from '../../ui/beschriftung.js';
import { spiele, spieleEnde, spieleZug } from '../../ui/ton.js';
import { archiviere } from '../archiv/daten.js';
import { pruefePartie } from '../erfolge/stand.js';
import { holeRat, kommentiere, verwirfRat, willKommentieren } from './coach.js';
import { schweig, sprich } from './spruch.js';
import { uhrAn, uhrAus, vorAus, vorbereiten } from './uhr.js';
import { zaehle } from '../statistik/daten.js';

export const merkeStellung = () =>
  state.partie.hist.push({
    g: engine.kopie(state.partie.g),
    letzt: state.partie.letzt,
    weg: state.partie.weg.map((a) => a.slice()),
  });

// Führt den Zug aus und lässt die Partie weiterlaufen. hinweis ersetzt die Meldung dazu.
export function ziehe(m, hinweis) {
  const kommentieren = !hinweis && willKommentieren(m);
  if (!istBot()) verwirfRat(); // der Kommentar zum eigenen Zug überdauert die Antwort des Bots
  leereAuswahl();
  merkeStellung();
  const g = state.partie.g,
    p = g.turn,
    vorher = engine.setzen(g);
  if (hinweis) state.partie.aus = hinweis;
  else if (state.partie.o.sp === 2 || !p) state.partie.aus = '';
  if (m.from === -2)
    state.partie.aus =
      state.partie.o.sp === 2
        ? wer(p) + L(' musste aussetzen', ' had to pass')
        : p
          ? derBot() + L(' musste aussetzen', ' had to pass')
          : L('Du musstest aussetzen', 'You had to pass');
  else state.animation = { to: m.to, d: m.from >= 0 ? engine.weglauf(g, m) : null };
  const alt = m.to >= 0 ? g.b[m.to] : 0;
  if (alt) state.partie.weg[alt < 0 ? 1 : 0].push(Math.abs(alt));
  spieleZug(g, m);
  engine.mach(g, m);
  state.partie.letzt = m.from === -2 ? null : { from: m.from, to: m.to, t: m.t };
  if (g.blind && vorher && state.partie.o.sp === 2) {
    if (!engine.setzen(g)) {
      state.partie.decke = 'auf';
      state.partie.letzt = null;
    } else if (g.turn !== p) {
      state.partie.decke = 'gib';
      state.partie.letzt = null;
    }
  }
  zaehle();
  pruefePartie();
  archiviere();
  sichern();
  zeichne();
  const e = engine.ende(g);
  if (e) spieleEnde(e, state.partie.o.sp === 1, true);
  sprich();
  // Vor weiter(), damit der Kommentar gerechnet ist, bevor der Bot antwortet
  if (kommentieren && !e) kommentiere(state.partie.hist.at(-1).g, m);
  weiter();
}

// Stößt an, was in der aktuellen Stellung als Nächstes passieren muss
export async function weiter() {
  if (engine.ende(state.partie.g) || state.partie.decke) {
    uhrAus();
    return;
  }
  if (state.partie.o.zeit && !state.partie.bereit && !engine.setzen(state.partie.g)) {
    uhrAus();
    if (state.vorbereitung === null) {
      vorbereiten(beginneNachVorbereitung);
      zeichne();
    }
    return;
  }
  if (istBot()) {
    uhrAus();
    if (state.botDenkt) return;
    state.botDenkt = true;
    const id = ++state.lauf,
      seit = Date.now(),
      blind = state.partie.g.blind && engine.setzen(state.partie.g);
    const r = await rechne(blind ? 'verdeckt' : 'bot', state.partie.g, botStaerke(state.partie.o));
    await warte(Math.max(0, 550 - (Date.now() - seit)));
    if (id !== state.lauf) return;
    state.botDenkt = false;
    if (!blind) return ziehe(r);
    for (const m of r) {
      merkeStellung();
      engine.mach(state.partie.g, m);
    }
    state.partie.letzt = null;
    state.partie.aus = L('Aufgedeckt!', 'Revealed!');
    spiele('setzen'); // einer für alle Figuren
    sichern();
    zeichne();
    return weiter();
  }
  const zs = engine.zuege(state.partie.g);
  if (zs.length === 1 && zs[0].from === -2) {
    const id = ++state.lauf;
    await warte(700);
    if (id === state.lauf) ziehe(zs[0]);
    return;
  }
  uhrAn(zieheZufaellig);
  if (state.partie.coach) holeRat();
}

function beginneNachVorbereitung() {
  state.partie.bereit = true;
  state.blick = null;
  sichern();
  zeichne();
  weiter();
}

// Zeit abgelaufen: die Vorschau wird gesetzt, sonst entscheidet der Zufall
function zieheZufaellig() {
  const zs = erlaubteZuege();
  const vorschau =
    state.probe !== null && zs.find((m) => m.t === state.hand && m.to === state.probe);
  if (vorschau)
    return ziehe(
      vorschau,
      L('Zeit abgelaufen, deine Vorschau wurde gesetzt', "Time's up, your preview was placed"),
    );
  if (!zs.length) return;
  const setz = engine.setzen(state.partie.g);
  ziehe(
    zs[(Math.random() * zs.length) | 0],
    L(
      `Zeit abgelaufen, der Zufall hat ${state.partie.o.sp === 1 ? 'für dich ' : ''}${setz ? 'gesetzt' : 'gezogen'}`,
      `Time's up, ${setz ? 'a random piece was placed' : 'a random move was played'}`,
    ),
  );
}

// Hält Bot, Uhr und Coach an, bevor eine andere Stellung an die Stelle der jetzigen tritt
export function brichAb() {
  state.lauf++;
  schweig();
  state.botDenkt = false;
  vorAus();
  uhrAus();
  verwirfRat();
  leereAuswahl();
}
