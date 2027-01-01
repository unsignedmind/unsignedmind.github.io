import { $ } from '../../lib/dom.js';
import { heute, warte } from '../../lib/zeit.js';
import * as engine from '../../engine/index.js';
import { rechne } from '../../engine/rechner.js';
import { datum } from '../../i18n/format.js';
import { L, RTYP } from '../../i18n/sprache.js';
import { hilfenAn, leereAuswahl, setzeZoom, sichern, state, zoomAn } from '../../state/zustand.js';
import { AKTIONEN } from '../../ui/aktionsleiste.js';
import { registriereAnsicht, zeichne } from '../../ui/ansicht.js';
import { betrachteGegner, waehleFigur } from '../../ui/auswahl.js';
import { spiele, spieleZug } from '../../ui/ton.js';
import { geheZu, registriereRoute } from '../../router.js';
import { kommentar, lobImRaetsel, tadelImRaetsel, aussichtslos, wendeText } from '../coach/text.js';
import { letzteStufe } from '../coach/tipp.js';
import { verwirfRat } from '../partie/coach.js';
import { pruefeDauer } from '../erfolge/stand.js';
import { kneifKlasse } from '../partie/kneifen.js';
import { zeichneRaetsel } from './ansicht.js';
import { findeWende, istVerloren } from '../coach/wende.js';
import { merkeLoesung, raetselVom, serie } from './raetsel.js';

export function raetselStart(tag, typ) {
  state.rueckblick = null;
  verwirfRat();
  leereAuswahl();
  state.raetsel = raetselVom(tag, typ);
  geheZu('aufgabe');
}

function raetselTipp(s) {
  const zs =
    state.raetsel.zustand === 'spiel' && !state.raetsel.g.turn ? engine.zuege(state.raetsel.g) : [];
  if (hilfenAn() && betrachteGegner(state.raetsel.g, s, zs, false)) return zeichne();
  if (!zs.length) return zeichne();
  const m = waehleFigur(state.raetsel.g, s, zs);
  if (m) raetselZug(m);
  else zeichne();
}

function fuehreRaetselzugAus(m) {
  state.animation = m.from >= 0 ? { to: m.to, d: engine.weglauf(state.raetsel.g, m) } : null;
  const alt = m.to >= 0 ? state.raetsel.g.b[m.to] : 0;
  if (alt) state.raetsel.weg[alt < 0 ? 1 : 0].push(Math.abs(alt));
  spieleZug(state.raetsel.g, m);
  engine.mach(state.raetsel.g, m);
  state.raetsel.letzt = m;
  state.raetsel.rat = null;
  state.raetsel.kommentar = null;
  state.raetsel.sucht = false; // eine laufende Suche gilt der alten Stellung
  leereAuswahl();
}

const nurAussetzen = (g) => engine.zuege(g)[0].from === -2;

// Eigener Zug, dann die Antwort von Dunkel
async function raetselZug(m) {
  const r = state.raetsel,
    nr = ++r.nr,
    noch = () => {
      const k = engine.zahl(r.g, 1);
      return L(
        `Dunkel hat noch ${k} ${k === 1 ? 'Figur' : 'Figuren'}.`,
        `Dark still has ${k} ${k === 1 ? 'piece' : 'pieces'}.`,
      );
    };
  r.wendeSucht = false;
  const davor = engine.kopie(r.g),
    n = r.rest,
    vorgesagt = r.rat?.stufe > 1 && r.rat.m.from === m.from && r.rat.m.to === m.to,
    loben = hilfenAn() && !vorgesagt && m.from >= 0 && engine.zuege(r.g).length > 1;
  r.hist.push({
    g: engine.kopie(r.g),
    weg: r.weg.map((a) => a.slice()),
    letzt: r.letzt,
    rest: r.rest,
    zug: { from: m.from, to: m.to, t: m.t },
  });
  fuehreRaetselzugAus(m);
  if (r.n) r.rest--; // die ganze Partie hat kein Zuglimit
  const falsch = (w) => {
    r.zustand = 'falsch';
    r.verloren = !r.n;
    r.wendeSucht = false;
    r.warum = w;
    zeichne();
  };
  const e = engine.ende(r.g);
  if (e) {
    if (e.sieger !== 0)
      return falsch(
        L(
          '10 Züge ohne Schlagen, das reicht nicht.',
          '10 moves without a capture, that is not enough.',
        ),
      );
    r.zustand = 'geloest';
    r.kronen = merkeLoesung(r);
    spiele('geloest', { nach: 0.5 });
    r.erfolg = pruefeDauer('dranbleiber', serie());
    return zeichne();
  }
  if (r.n && !r.rest) return falsch(noch());
  zeichne();
  if (!r.n && loben) kommentiere(r, davor, m); // vor der Antwort, die danach gerechnet wird
  const [a] = await Promise.all([
    r.n
      ? rechne('raetselantwort', r.g, r.rest)
      : rechne('bot', r.g, engine.STAERKE.mittel).then((m) => ({ m, ok: true })),
    warte(700),
  ]);
  if (state.raetsel !== r || nr !== r.nr) return;
  const { kommentar: gesagt } = r;
  fuehreRaetselzugAus(a.m);
  const f = engine.ende(r.g);
  if (f)
    return falsch(
      f.sieger === 1
        ? r.n
          ? L('Dunkel gewinnt sogar.', 'Dark even wins.')
          : L('Dunkel hat gewonnen.', 'Dark has won.')
        : L(
            '10 Züge ohne Schlagen, das reicht nicht.',
            '10 moves without a capture, that is not enough.',
          ),
    );
  if (!a.ok)
    return falsch(
      m.from < 0
        ? L('Nach dieser Antwort reicht es nicht mehr.', 'After this reply it is no longer enough.')
        : tadelImRaetsel(davor, m, a.m, n),
    );
  r.kommentar = r.n ? (loben ? lobImRaetsel(davor, m, n) : null) : gesagt;
  zeichne();
  if (nurAussetzen(r.g)) {
    await warte(700);
    if (state.raetsel === r && nr === r.nr) raetselZug(engine.zuege(r.g)[0]);
  } // kein Zug möglich: aussetzen
}

// Ganze Partie: beurteilt den eigenen Zug. Der bessere bleibt geheim, dafür gibt es den Hinweis.
async function kommentiere(r, g, m) {
  const { nr } = r;
  const [u] = await Promise.all([rechne('beurteile', g, m), warte(300)]); // erst die Zuganimation
  if (state.raetsel !== r || nr !== r.nr || r.zustand !== 'spiel' || r.rat) return;
  const wusste = r.verloren;
  r.verloren = istVerloren(u.ges ?? u.w);
  r.kommentar = kommentar(g, m, u, false);
  if (istVerloren(u.w) && !wusste) r.kommentar = aussichtslos();
  if (r.kommentar || r.verloren !== wusste) zeichne();
}

// Setzt das Rätsel auf den Stand h aus r.hist
function springeZurueck(r, h) {
  r.nr++;
  Object.assign(r, h, {
    zustand: 'spiel',
    rat: null,
    kommentar: null,
    sucht: false,
    wendeSucht: false,
    verloren: false,
  });
  r.versuch++;
  leereAuswahl();
  state.animation = null;
}

export function initRaetsel() {
  registriereAnsicht('raetsel', {
    zeichne: zeichneRaetsel,
    titel() {
      const { typ, tag } = state.raetsel;
      return [
        typ === 'partie'
          ? L('Partie des Tages', 'Game of the day')
          : RTYP[typ] + L('es Rätsel', ' puzzle'),
        datum(tag),
      ];
    },
    klasse: () => `ra ${kneifKlasse()}`,
    tippe: raetselTipp,
  });
  registriereRoute('aufgabe', {
    pruefe() {
      if (state.raetsel) return null;
      raetselStart(heute()); // kommt mit geladenem Rätsel hierher zurück
      return false;
    },
    verlasse() {
      state.raetsel = null;
    },
  });

  AKTIONEN.rhilf = async () => {
    const r = state.raetsel,
      nr = r.nr;
    if (r.sucht || nurAussetzen(r.g)) return;
    if (!r.rat) {
      r.sucht = true;
      zeichne();
      const x = await rechne('rate', r.g, r.rest);
      if (state.raetsel !== r || nr !== r.nr) return;
      r.sucht = false;
      if (!x) return zeichne();
      r.rat = { ...x, stufe: 0 };
      if (!r.n) r.verloren = istVerloren(x.m.w);
    }
    if (r.rat.zu) {
      r.rat.zu = false;
      state.blick = null;
      return zeichne();
    }
    if (r.rat.stufe >= letzteStufe(r.rat)) return;
    r.rat.stufe++;
    r.hilfe++;
    r.kommentar = null;
    state.blick = null;
    state.auswahl = r.rat.m.from;
    zeichne();
  };
  $('rzoom').onclick = () => {
    setzeZoom(!zoomAn());
    zeichne();
  };
  AKTIONEN.rauge = () => {
    state.partie.rhilfen = !hilfenAn();
    state.blick = null;
    sichern();
    zeichne();
  };
  // Zurück zum eigenen Zug, vor dem die ganze Partie noch offen war
  AKTIONEN.rwende = async () => {
    const r = state.raetsel,
      nr = ++r.nr;
    r.wendeSucht = true;
    r.sucht = false;
    zeichne();
    const zuege = r.hist.map((h, i) => ({ g: h.g, m: h.zug, i })).filter(({ m }) => m.from >= 0),
      k = await findeWende(zuege, () => state.raetsel === r && nr === r.nr);
    if (k === null) return;
    const { g, m, i } = zuege[Math.max(0, k)],
      h = r.hist[i];
    r.hist.length = i;
    springeZurueck(r, h);
    r.kommentar = wendeText(g, k < 0 ? null : m);
    zeichne();
  };
  // Nimmt den letzten eigenen Zug samt Antwort zurück, auch während Dunkel noch antwortet
  AKTIONEN.rzur = () => {
    const r = state.raetsel;
    let h = r.hist.pop();
    if (!h) return;
    // Ausgesetzt wird von selbst, dort gibt es nichts zu entscheiden
    while (nurAussetzen(h.g) && r.hist.length) h = r.hist.pop();
    springeZurueck(r, h);
    zeichne();
  };
  AKTIONEN.rneu = () => {
    const { hilfe, versuch, tag, typ } = state.raetsel;
    state.raetsel = raetselVom(tag, typ);
    state.raetsel.hilfe = hilfe;
    state.raetsel.versuch = versuch + 1;
    leereAuswahl();
    zeichne();
  };
}
