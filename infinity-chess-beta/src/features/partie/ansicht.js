// Zeichnet die laufende oder beendete Partie
import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { DU, L, NAME } from '../../i18n/sprache.js';
import {
  darfZoom,
  erlaubteZuege,
  hatZuege,
  istBot,
  istGewertet,
  mitCoach,
  state,
  zoomAn,
} from '../../state/zustand.js';
import { zeigeAktionen } from '../../ui/aktionsleiste.js';
import { blickText, derBot, vorzeitigText, wer } from '../../ui/beschriftung.js';
import { zeigeBlase } from '../../ui/blase.js';
import { gesicht } from '../../ui/gesicht.js';
import { maleBrett } from '../../ui/brett.js';
import { zeigeMeldung, zeigeSeite } from '../../ui/seiten.js';
import { tippText } from '../coach/text.js';
import { tippFertig, tippKnopf, tippMarken } from '../coach/tipp.js';
import { zeigeErfolgszeile } from '../erfolge/zeile.js';
import { kannAufgeben, kannRemis } from './beenden.js';
import { schliesseBlase } from './coach.js';
import { zeigeDecke, zeigeEnde } from './ende.js';
import { zeigeLohn } from './lohn.js';
import { wartet, zeigeUhr, zeigeVor } from './uhr.js';

// Vorschau beim Aufstellen: Brett mit der Figur darauf und alle Felder, die sie von dort angreift oder deckt
function vorschau(g, s, t) {
  const p = g.turn,
    h = engine.kopie(g);
  h.b[s] = p ? -t : t;
  const v = { g: h, feld: s, schlag: new Set(), zug: new Set(), deckt: new Set() };
  engine.ziele(h, s, (z) => {
    const x = h.b[z];
    if (z !== s) (x && (x < 0 ? 1 : 0) === p ? v.deckt : v.schlag).add(z);
  });
  if (t === 1) {
    const z = engine.vor(h, s);
    if (z >= 0 && !h.b[z] && !v.schlag.has(z)) v.zug.add(z);
  }
  return v;
}

// Gibt es einen eigenen Zug zum Zurücknehmen? Verdeckt Aufgestelltes bleibt nach dem Aufdecken stehen.
function kannZurueck() {
  if (state.partie.o.zeit || state.partie.decke || !state.partie.hist.length) return false;
  if (state.partie.g.auf !== undefined) return true; // nimmt nur Aufgabe oder Einigung zurück
  let i = state.partie.hist.length - 1;
  if (state.partie.o.sp === 1) while (i >= 0 && state.partie.hist[i].g.turn !== 0) i--;
  if (i < 0) return false;
  const h = state.partie.hist[i].g;
  return (
    !(h.blind && engine.setzen(h)) ||
    (engine.setzen(state.partie.g) && h.turn === state.partie.g.turn)
  );
}

// Eigene Figuren, die der Gegner schlagen könnte
function bedrohteFelder(g, p) {
  const droht = new Set();
  g.b.forEach((x, s) => {
    if (x && (x < 0 ? 1 : 0) !== p)
      engine.ziele(g, s, (z) => {
        if (g.b[z] && (g.b[z] < 0 ? 1 : 0) === p) droht.add(z);
      });
  });
  return droht;
}

// ---- Meldungen, jeweils [Titel, Unterzeile]
function endeText(e) {
  const t =
    e.sieger < 0
      ? L('Remis', 'Draw')
      : state.partie.o.sp === 1
        ? e.sieger
          ? derBot() + L(' gewinnt', ' wins')
          : L('Du gewinnst!', 'You win!')
        : wer(e.sieger) + L(' gewinnt!', ' wins!');
  const u =
    state.partie.g.auf !== undefined
      ? vorzeitigText(state.partie.g.auf)
      : e.grund === 'ruhe'
        ? L('10 Züge pro Seite ohne Schlagen', '10 moves each without a capture')
        : L('Nur noch eine Figur übrig', 'Only one piece left');
  return [t, u];
}

function zugText(g, setz) {
  const p = g.turn;
  let t,
    u = '';
  const du = state.partie.o.sp === 1;
  if (istBot())
    t =
      derBot() +
      (setz ? L(' stellt auf …', ' is setting up …') : L(' überlegt …', ' is thinking …'));
  else if (setz)
    t = (du ? L('Setze: ', 'Place: ') : wer(p) + L(' setzt: ', ' places: ')) + NAME[state.hand];
  else t = du ? L('Du bist am Zug', 'Your move') : L(wer(p) + ' ist am Zug', wer(p) + ' to move');
  if (setz)
    u = g.blind
      ? L(
          `Nur in deine ${g.f.n === 7 ? 'drei' : 'zwei'} hinteren Reihen, verdeckt`,
          `Only in your back ${g.f.n === 7 ? 'three' : 'two'} rows, hidden`,
        )
      : state.hand === 1 && !istBot()
        ? L(
            'Bauern überall, nur nicht in die hinterste gegnerische Reihe',
            "Pawns go anywhere except the opponent's back row",
          )
        : wer(g.start) === DU
          ? L('Danach ziehst du zuerst', 'You move first after that')
          : L(
              'Danach zieht ' + (du ? derBot(true) : wer(g.start)) + ' zuerst',
              (du ? derBot() : wer(g.start)) + ' moves first after that',
            );
  else if (g.quiet >= 8) {
    const r = Math.ceil((engine.QUIET - g.quiet) / 2);
    u = L(
      `Noch ${r} ${r === 1 ? 'Zug' : 'Züge'} pro Seite ohne Schlagen, dann wird gezählt`,
      `${r} more ${r === 1 ? 'move' : 'moves'} each without a capture, then pieces are counted`,
    );
  }
  if (wartet() && !(state.hand === 1 && !g.blind))
    u = g.blind
      ? u
      : L('Die Zeit läuft ab deiner ersten Figur', 'The clock starts with your first piece');
  if (state.partie.aus) u = state.partie.aus;
  return [t, u];
}

// Was die Figur auf dem Vorschaufeld angreift und deckt
function vorschauText(pv, bedroht) {
  const n = [...pv.schlag].filter((z) => pv.g.b[z]).length,
    d = pv.deckt.size,
    l = [];
  if (n)
    l.push(
      L(
        `greift ${n === 1 ? 'eine Figur' : n + ' Figuren'} an`,
        `attacks ${n === 1 ? 'one piece' : n + ' pieces'}`,
      ),
    );
  if (d)
    l.push(
      L(
        `deckt ${d === 1 ? 'eine eigene' : d + ' eigene'}`,
        `protects ${d === 1 ? 'one of yours' : d + ' of yours'}`,
      ),
    );
  if (bedroht) l.push(L('ist selbst bedroht', 'is under attack itself'));
  const t = L(
    NAME[state.hand] + ' hier setzen?',
    'Place ' + NAME[state.hand].toLowerCase() + ' here?',
  );
  const u = l.length
    ? L(state.hand === 5 ? 'Sie ' : 'Er ', 'It ') +
      (l.length > 1 ? l.slice(0, -1).join(', ') + L(' und ', ' and ') : '') +
      l[l.length - 1]
    : state.hand === 1
      ? L(
          'Violett: dort schlägt er. Punkt: dorthin zieht er.',
          'Purple: it captures there. Dot: it moves there.',
        )
      : L(
          'Violett: Felder, die ' + (state.hand === 5 ? 'sie' : 'er') + ' erreicht',
          'Purple: squares it can reach',
        );
  return [t, u];
}

const gleichText = (g) => [
  L('Schau dir das Brett an', 'Take a look at the board'),
  wer(g.turn) === DU
    ? L('Gleich ziehst du zuerst', 'You move first in a moment')
    : L(
        'Gleich zieht ' + (state.partie.o.sp === 1 ? derBot(true) : wer(g.turn)) + ' zuerst',
        (state.partie.o.sp === 1 ? derBot() : wer(g.turn)) + ' moves first in a moment',
      ),
];

// ---- Teile des Bildschirms
function zeigeVorbereitung([titel, text]) {
  $('vorb').querySelector('b').textContent = titel;
  $('vorb').querySelector('span').textContent = text;
  zeigeVor();
}

// Overlay über dem Brett: Übergabe, Ergebnis oder nichts
function zeigeOverlay(e) {
  if (!e) state.endeZu = false;
  if (state.partie.decke) zeigeDecke();
  else if (e && !state.endeZu) {
    if ($('aus').hidden || $('aus').className === 'decke') zeigeEnde(e);
  } else $('aus').hidden = true;
}

// Sprechblase des Coaches, null wenn er gerade nichts sagt
function coachBlase(g, unterzeile) {
  if (!mitCoach()) return null;
  if (state.wendeSucht)
    return {
      titel: L('Ich suche den entscheidenden Zug …', 'Looking for the decisive move …'),
      knopf: 'wende',
    };
  if (state.rat)
    return state.rat.zu
      ? null
      : { ...tippText(g, state.rat, 0), knopf: 'tipp', zu: schliesseBlase };
  if (state.ratSucht)
    return { titel: L('Der Coach überlegt …', 'The coach is thinking …'), knopf: 'tipp' };
  return state.kommentar && { ...state.kommentar, fuss: unterzeile, zu: schliesseBlase };
}

function zeigeCoachOptionen() {
  $('coach').checked = !!state.partie.coach;
  $('warn').checked = state.partie.warn;
  $('coachzeile').hidden = $('warnzeile').hidden = !mitCoach();
}

function partieAktionen(e, setz, pv) {
  const zoom = darfZoom() &&
    !e && ['zoom', zoomAn() ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out'), false];
  if (pv)
    return [
      zoom,
      ['probeweg', L('Doch nicht', 'Cancel'), false],
      ['probeja', L('Hier setzen', 'Place here'), false, 1],
    ];
  const keinTipp =
    istBot() || state.ratSucht || state.vorbereitung !== null || tippFertig(state.rat);
  const frei = !istGewertet();
  return [
    zoom,
    frei && !state.partie.o.zeit && ['zurueck', L('Rückgängig', 'Undo'), !kannZurueck()],
    frei &&
      setz &&
      !e && ['rest', L('Rest zufällig', 'Place the rest'), istBot() || !!state.partie.decke],
    mitCoach() &&
      !e &&
      !state.partie.o.zeit &&
      state.partie.verloren && [
        'wende',
        L('Zum Fehler', 'To mistake'),
        istBot() || state.wendeSucht,
      ],
    mitCoach() && !e && ['tipp', tippKnopf(state.rat, L('Tipp', 'Hint')), keinTipp],
    e && hatZuege(state.partie) && ['rueckblick', L('Rückblick', 'Review'), false],
    e && ['nochmal', L('Neue Runde', 'New game'), false, 1],
    !e && ['aufgeben', L('Aufgeben', 'Resign'), !kannAufgeben()],
    !e && !setz && ['remis', L('Remis anbieten', 'Offer draw'), !kannRemis()],
  ];
}

// Verwirft Handfigur, Blick und Vorschau, die zur Stellung nicht mehr passen
function pruefeAuswahl(g, setz, zs) {
  const vorrat = g.hand[g.turn];
  if (setz && !vorrat[state.hand]) state.hand = [4, 3, 2, 5, 1].find((t) => vorrat[t]) || 0;
  if (state.blick !== null && (!mitCoach() || g.b[state.blick] >= 0)) state.blick = null;
  if (
    state.probe !== null &&
    !(setz && mitCoach() && zs.some((m) => m.t === state.hand && m.to === state.probe))
  )
    state.probe = null;
}

export function zeichnePartie() {
  const { partie } = state;
  const g = partie.g;
  const p = g.turn;
  const e = engine.ende(g);
  const setz = engine.setzen(g);
  const zs = erlaubteZuege();
  pruefeAuswahl(g, setz, zs);

  const schaut = state.blick !== null;
  const pv = state.probe !== null && !schaut ? vorschau(g, state.probe, state.hand) : null;
  const gezeigt = pv ? pv.g : g; // in der Vorschau steht die Figur schon auf dem Brett
  const ziele = (schaut || pv ? [] : zs).filter((m) =>
    setz ? m.t === state.hand : m.from === state.auswahl,
  );
  const droht =
    partie.warn && mitCoach() && !e && !istBot() ? bedrohteFelder(gezeigt, p) : new Set();
  const versteckt = g.blind && setz && partie.o.sp === 2 ? 1 - p : null;

  maleBrett(gezeigt, {
    weit: darfZoom() && (zoomAn() || state.kneift) && !e,
    ziel: new Set(ziele.map((m) => m.to)),
    droht,
    versteckt,
    blick: state.blick,
    probe: pv,
    ...tippMarken(state.rat),
    wahl: state.auswahl,
    letzt: partie.letzt,
  });
  for (const q of [0, 1])
    zeigeSeite(q, g, {
      an: setz && !e && !istBot() && !partie.decke ? p : -1,
      dran: e ? -1 : p,
      weg: partie.weg,
      bild: q ? gesicht(partie.o) : '',
      versteckt,
    });

  const text = schaut
    ? blickText(g)
    : pv
      ? vorschauText(pv, droht.has(state.probe))
      : e
        ? endeText(e)
        : zugText(g, setz);
  zeigeMeldung(...text);
  const wartezeit = state.vorbereitung !== null;
  $('vorb').hidden = !wartezeit;
  if (wartezeit) zeigeVorbereitung(schaut ? text : gleichText(g));
  zeigeOverlay(e);
  const blase = e || schaut || pv || wartezeit ? null : coachBlase(g, text[1]);
  const lohn = zeigeLohn(!!e && !state.endeZu),
    erfolge = zeigeErfolgszeile(!!e && !state.endeZu);
  $('status').hidden = !!blase || wartezeit || lohn || erfolge;
  zeigeCoachOptionen();
  zeigeAktionen(partieAktionen(e, setz, pv));
  zeigeBlase(blase);
  zeigeUhr();
}
