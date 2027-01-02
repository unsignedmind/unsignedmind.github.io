// Meldungen zur Partie, jeweils [Titel, Unterzeile]
import * as engine from '../../engine/index.js';
import { DU, L, NAME } from '../../i18n/sprache.ts';
import { istBot } from '../../state/abfragen.ts';
import type { Ausgang, Partie, Stellung } from '../../state/typen.ts';
import { derBot, vorzeitigText, wer } from '../../ui/beschriftung.ts';
import type { Vorschau } from '../../ui/brett/zellen.ts';
import type { Meldung } from '../../ui/feld/typen.ts';
import { wartet } from './uhr.ts';

export function endeText({ o, g }: Partie, e: Ausgang): Meldung {
  const t =
    e.sieger < 0
      ? L('Remis', 'Draw')
      : o.sp === 1
        ? e.sieger
          ? derBot(o) + L(' gewinnt', ' wins')
          : L('Du gewinnst!', 'You win!')
        : wer(o, e.sieger ? 1 : 0) + L(' gewinnt!', ' wins!');
  const u =
    g.auf !== undefined
      ? vorzeitigText(o, g.auf)
      : e.grund === 'ruhe'
        ? L('10 Züge pro Seite ohne Schlagen', '10 moves each without a capture')
        : L('Nur noch eine Figur übrig', 'Only one piece left');
  return [t, u];
}

function aufstellText(partie: Partie, hand: number): string {
  const { g, o } = partie;
  const du = o.sp === 1;
  if (g.blind)
    return L(
      `Nur in deine ${g.f.n === 7 ? 'drei' : 'zwei'} hinteren Reihen, verdeckt`,
      `Only in your back ${g.f.n === 7 ? 'three' : 'two'} rows, hidden`,
    );
  if (hand === 1 && !istBot(partie))
    return L(
      'Bauern überall, nur nicht in die hinterste gegnerische Reihe',
      "Pawns go anywhere except the opponent's back row",
    );
  if (wer(o, g.start) === DU) return L('Danach ziehst du zuerst', 'You move first after that');
  return L(
    `Danach zieht ${du ? derBot(o, true) : wer(o, g.start)} zuerst`,
    `${du ? derBot(o) : wer(o, g.start)} moves first after that`,
  );
}

function ruheText({ quiet }: Stellung): string {
  if (quiet < 8) return '';
  const r = Math.ceil((engine.QUIET - quiet) / 2);
  return L(
    `Noch ${r} ${r === 1 ? 'Zug' : 'Züge'} pro Seite ohne Schlagen, dann wird gezählt`,
    `${r} more ${r === 1 ? 'move' : 'moves'} each without a capture, then pieces are counted`,
  );
}

export function zugText(partie: Partie, hand: number): Meldung {
  const { g, o } = partie;
  const setz = engine.setzen(g);
  const du = o.sp === 1;
  const name = wer(o, g.turn);
  const t = istBot(partie)
    ? derBot(o) +
      (setz ? L(' stellt auf …', ' is setting up …') : L(' überlegt …', ' is thinking …'))
    : setz
      ? (du ? L('Setze: ', 'Place: ') : name + L(' setzt: ', ' places: ')) + NAME[hand]
      : du
        ? L('Du bist am Zug', 'Your move')
        : name + L(' ist am Zug', ' to move');
  if (partie.aus) return [t, partie.aus];
  if (wartet(partie) && hand !== 1 && !g.blind)
    return [
      t,
      L('Die Zeit läuft ab deiner ersten Figur', 'The clock starts with your first piece'),
    ];
  return [t, setz ? aufstellText(partie, hand) : ruheText(g)];
}

// Was die Figur auf dem Vorschaufeld angreift und deckt
export function vorschauText(pv: Vorschau, hand: number, bedroht: boolean): Meldung {
  const n = [...pv.schlag].filter((z) => pv.g.b[z]).length;
  const d = pv.deckt.size;
  const er = hand === 5 ? 'sie' : 'er';
  const l = [
    n > 0 &&
      L(
        `greift ${n === 1 ? 'eine Figur' : n + ' Figuren'} an`,
        `attacks ${n === 1 ? 'one piece' : n + ' pieces'}`,
      ),
    d > 0 &&
      L(
        `deckt ${d === 1 ? 'eine eigene' : d + ' eigene'}`,
        `protects ${d === 1 ? 'one of yours' : d + ' of yours'}`,
      ),
    bedroht && L('ist selbst bedroht', 'is under attack itself'),
  ].filter((x) => x !== false);
  const u = l.length
    ? L(hand === 5 ? 'Sie ' : 'Er ', 'It ') +
      (l.length > 1 ? l.slice(0, -1).join(', ') + L(' und ', ' and ') : '') +
      l.at(-1)
    : hand === 1
      ? L(
          'Violett: dort schlägt er. Punkt: dorthin zieht er.',
          'Purple: it captures there. Dot: it moves there.',
        )
      : L(`Violett: Felder, die ${er} erreicht`, 'Purple: squares it can reach');
  return [L(`${NAME[hand]} hier setzen?`, `Place ${NAME[hand].toLowerCase()} here?`), u];
}

// Während des Vorlaufs
export function gleichText({ g, o }: Partie): Meldung {
  const du = o.sp === 1;
  return [
    L('Schau dir das Brett an', 'Take a look at the board'),
    wer(o, g.turn) === DU
      ? L('Gleich ziehst du zuerst', 'You move first in a moment')
      : L(
          `Gleich zieht ${du ? derBot(o, true) : wer(o, g.turn)} zuerst`,
          `${du ? derBot(o) : wer(o, g.turn)} moves first in a moment`,
        ),
  ];
}
