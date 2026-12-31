import * as engine from '../../engine/index.js';
import { rechne } from '../../engine/rechner.js';
import { AKK, L, NAME } from '../../i18n/sprache.js';
import { erlaubteZuege, koordAn, mitCoach, state } from '../../state/zustand.js';
import { zeichne } from '../../ui/ansicht.js';
import { feldname, wegname } from '../../ui/feldnamen.js';

// Coach: sucht mit voller Stärke und begründet den Zug aus der Stellung davor und danach
let ratNr = 0;

function angriffe(g, p) {
  const z = new Set();
  g.b.forEach((x, s) => {
    if (x && (x < 0 ? 1 : 0) === p) engine.ziele(g, s, (q) => z.add(q));
  });
  return z;
}

export function begruende(g, m, ohneAusblick) {
  const p = g.turn,
    q = 1 - p,
    setz = m.from < 0,
    b = g.b,
    h = engine.kopie(g);
  if (setz && g.blind)
    return L(
      'Bewährt sich gegen viele mögliche Aufstellungen des Gegners.',
      'Holds up well against many possible enemy setups.',
    );
  engine.mach(h, m);
  const eigen = (b, s) => b[s] && (b[s] < 0 ? 1 : 0) === p,
    neuT = Math.abs(h.b[m.to]);
  const vor = angriffe(g, q),
    nach = angriffe(h, q),
    deckVor = angriffe(g, p),
    deckNach = angriffe(h, p),
    g1 = [];
  if (!setz && b[m.to]) g1.push(L('schlägt ', 'captures ') + AKK[Math.abs(b[m.to])]);
  if (neuT !== m.t) g1.push(L('wird zur Dame', 'promotes to a queen'));
  if (!setz && vor.has(m.from) && !nach.has(m.to))
    g1.push(L('bringt sich in Sicherheit', 'moves to safety'));
  const ziel = [];
  engine.ziele(h, m.to, (z) => {
    if (h.b[z] && !eigen(h.b, z) && !ziel.includes(z)) ziel.push(z);
  });
  if (ziel.length > 1)
    g1.push(
      L(`greift ${ziel.length} Figuren zugleich an`, `attacks ${ziel.length} pieces at once`),
    );
  else if (ziel.length)
    g1.push(
      L('greift ' + AKK[Math.abs(h.b[ziel[0]])] + ' an', 'attacks ' + AKK[Math.abs(h.b[ziel[0]])]),
    );
  const deckt = h.b.findIndex(
    (x, s) => s !== m.to && eigen(h.b, s) && nach.has(s) && deckNach.has(s) && !deckVor.has(s),
  );
  if (deckt >= 0) g1.push(L('deckt ', 'protects ') + AKK[Math.abs(h.b[deckt])]);
  if (setz && !nach.has(m.to)) g1.push(L('steht dort sicher', 'is safe there'));
  let t = g1.slice(0, 3);
  t =
    t.length > 1
      ? t.slice(0, -1).join(', ') + L(' und ', ' and ') + t[t.length - 1]
      : t[0] || L('hält die Stellung am besten zusammen', 'holds the position together best');
  t = t[0].toUpperCase() + t.slice(1) + '.';
  const w = m.w || 0,
    rest = engine.WIN - Math.abs(w);
  if (rest < 100 && !engine.setzen(g) && !ohneAusblick)
    t +=
      w > 0
        ? rest <= 1
          ? L(' Damit ist die Partie gewonnen.', ' That wins the game.')
          : L(' Von hier aus kannst du den Sieg erzwingen.', ' From here you can force a win.')
        : L(
            ' Gegen gutes Spiel ist die Partie verloren, das hält am längsten durch.',
            ' Against good play the game is lost, this holds out longest.',
          );
  return t;
}

export function verwirfRat() {
  state.rat = null;
  state.ratSucht = false;
  ratNr++;
}

export async function holeRat() {
  if (!mitCoach() || state.rat || state.ratSucht || state.bildschirm !== 'partie') return;
  const zs = erlaubteZuege();
  if (!zs.length || zs[0].from === -2) return;
  state.ratSucht = true;
  const id = ++ratNr;
  zeichne();
  const m = await rechne('bot', state.partie.g, engine.STAERKE.voll);
  if (id !== ratNr) return;
  state.ratSucht = false;
  const setz = m.from < 0;
  state.rat = {
    from: m.from,
    to: m.to,
    titel:
      (setz ? L('Setze: ', 'Place: ') : L('Ziehe: ', 'Move: ')) +
      NAME[m.t] +
      (koordAn()
        ? (setz
            ? L(' auf ', ' on ')
            : ' ' + feldname(state.partie.g.f.n, m.from) + L(' nach ', ' to ')) +
          feldname(state.partie.g.f.n, m.to) +
          wegname(state.partie.g, m)
        : wegname(state.partie.g, m) + L(' auf das türkise Feld', ' to the turquoise square')),
    grund: begruende(state.partie.g, m),
  };
  if (setz) state.hand = m.t;
  else if (state.blick === null) state.auswahl = m.from;
  zeichne();
}
