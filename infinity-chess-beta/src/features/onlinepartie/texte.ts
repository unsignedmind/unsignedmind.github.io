// Meldungen unter dem Brett, jeweils [Titel, Unterzeile]
import * as engine from '../../engine/index.js';
import { L, NAME } from '../../i18n/sprache.ts';
import type { Onlinepartie } from '../../state/online.ts';
import type { Partie } from '../../state/typen.ts';
import { vorzeitigText } from '../../ui/beschriftung.ts';
import type { Meldung } from '../../ui/feld/typen.ts';
import { gegnername } from './bau.ts';
import { hatRemisangebot, kannBeanspruchen } from './beenden.ts';
import { stelltVerdecktAuf } from './tippen.ts';

export interface Umstaende {
  readonly verbunden: boolean;
  readonly getrennt: boolean; // schon einige Sekunden
  readonly jetzt: number;
  readonly rest: boolean; // der Rest wird zufällig gesetzt
  readonly hinweis: string | null;
}

function setzText({ g }: Partie, hand: number, name: string): string {
  if (hand === 1)
    return L(
      'Bauern überall, nur nicht in die hinterste gegnerische Reihe',
      "Pawns go anywhere except the opponent's back row",
    );
  return g.start
    ? L(`Danach zieht ${name} zuerst`, `${name} moves first after that`)
    : L('Danach ziehst du zuerst', 'You move first after that');
}

function ruheText(quiet: number): string {
  if (quiet < 8) return '';
  const r = Math.ceil((engine.QUIET - quiet) / 2);
  return L(
    `Noch ${r} ${r === 1 ? 'Zug' : 'Züge'} pro Seite ohne Schlagen, dann wird gezählt`,
    `${r} more ${r === 1 ? 'move' : 'moves'} each without a capture, then pieces are counted`,
  );
}

function endeText(p: Onlinepartie): Meldung {
  const e = p.netz.ergebnis;
  const zaehltNicht = L('Die Partie zählt nicht', "The game doesn't count");
  if (!e || e.grund === 'abbruch') return [L('Abgebrochen', 'Cancelled'), zaehltNicht];
  if (e.grund === 'strittig') return [L('Ohne Wertung beendet', 'Ended unrated'), zaehltNicht];
  const auf = p.partie?.g.auf;
  return [
    e.sieger < 0
      ? L('Remis', 'Draw')
      : e.sieger === p.ich
        ? L('Du gewinnst!', 'You win!')
        : gegnername(p.gegner) + L(' gewinnt', ' wins'),
    p.partie && auf !== undefined
      ? vorzeitigText(p.partie.o, auf)
      : e.grund === 'ruhe'
        ? L('10 Züge pro Seite ohne Schlagen', '10 moves each without a capture')
        : L('Nur noch eine Figur übrig', 'Only one piece left'),
  ];
}

// Kleingedrucktes, während der Gegner dran ist
function warteText(p: Onlinepartie, { aus, g }: Partie, u: Umstaende): string {
  const name = gegnername(p.gegner);
  const { remis, stand, kopf } = p.netz;
  if (kannBeanspruchen(p, u.jetzt))
    return L(
      `${name} hat zu lange nicht gezogen. Du kannst den Sieg beanspruchen.`,
      `${name} took too long to move. You can claim the win.`,
    );
  if (remis?.von === p.ich && stand && stand.n - remis.bei <= 1)
    return remis.nein
      ? L(`${name} lehnt dein Remis ab`, `${name} declined your draw offer`)
      : L('Du hast Remis angeboten', 'You offered a draw');
  const ruhe = ruheText(g.quiet);
  if (u.hinweis || aus || ruhe || kopf.zeit) return u.hinweis || aus || ruhe;
  return L(
    'Du kannst die App schließen und später weiterspielen',
    'You can close the app and continue later',
  );
}

function aufbauText(p: Onlinepartie, hand: number): Meldung | null {
  const { n, art } = p.netz.kopf;
  const name = gegnername(p.gegner);
  if (stelltVerdecktAuf(p))
    return [
      L('Setze: ', 'Place: ') + NAME[hand],
      L(
        `Nur in deine ${n === 7 ? 'drei' : 'zwei'} hinteren Reihen, verdeckt`,
        `Only in your back ${n === 7 ? 'three' : 'two'} rows, hidden`,
      ),
    ];
  if (p.phase === 'einkauf') return [L('Stell deine Armee zusammen', 'Put your army together'), ''];
  if (p.phase !== 'gegnerbaut') return null;
  return [
    art === 'armee'
      ? L(`${name} stellt noch eine Armee zusammen`, `${name} is still choosing an army`)
      : L(`${name} stellt noch auf`, `${name} is still setting up`),
    L('Du stehst bereit', 'You are ready'),
  ];
}

export function meldungVon(p: Onlinepartie, hand: number, u: Umstaende): Meldung {
  const name = gegnername(p.gegner);
  const { partie, phase } = p;
  if (phase === 'ende') return endeText(p);
  if (p.fehler === 'version')
    return [
      L('Andere Version der App', 'Different app version'),
      L(
        'Hier kannst du nur zusehen. Weiter geht es, wenn ihr beide das neueste Update habt.',
        'You can only watch here. Continue once you both have the latest update.',
      ),
    ];
  if (p.fehler)
    return [
      L('Das erlauben die Regeln nicht', 'The rules do not allow this'),
      L(
        `Von ${name} kam etwas Unmögliches. Du kannst die Partie ohne Wertung beenden.`,
        `${name} sent something impossible. You can end the game unrated.`,
      ),
    ];
  if (p.ausstehend && !u.verbunden)
    return [
      L('Warte auf Verbindung …', 'Waiting for connection …'),
      p.netz.stand
        ? L('Dein Zug ist gespeichert', 'Your move is saved')
        : L('Deine Aufstellung ist gespeichert', 'Your setup is saved'),
    ];
  const aufbau = aufbauText(p, hand);
  if (aufbau) return aufbau;
  if (phase === 'behauptet')
    return [
      L('Zu Ende gespielt', 'Game finished'),
      L(
        `Das Ergebnis zählt, sobald ${name} die App öffnet`,
        `The result counts once ${name} opens the app`,
      ),
    ];
  if (!partie) return [L('Partie lädt …', 'Loading the game …'), ''];
  const setzt = phase === 'setzen';
  if (partie.g.turn)
    return [
      name + (setzt ? L(' stellt auf …', ' is setting up …') : L(' ist am Zug', ' to move')),
      u.getrennt
        ? L('Warte auf Verbindung …', 'Waiting for connection …')
        : warteText(p, partie, u),
    ];
  if (setzt && u.rest) return [L('Der Rest wird gesetzt …', 'Placing the rest …'), ''];
  // Beim Aufstellen kann man mehrmals hintereinander dran sein, der vorige Zug ist noch unterwegs
  if (!p.dran) return [L('Wird gesendet …', 'Sending …'), ''];
  return [
    setzt ? L('Setze: ', 'Place: ') + NAME[hand] : L('Du bist am Zug', 'Your move'),
    u.getrennt
      ? L(
          'Kein Netz. Dein Zug wird gesendet, sobald du wieder online bist.',
          'No connection. Your move will be sent once you are back online.',
        )
      : hatRemisangebot(p)
        ? L(`${name} bietet Remis an`, `${name} offers a draw`)
        : partie.aus ||
          u.hinweis ||
          (setzt ? setzText(partie, hand, name) : ruheText(partie.g.quiet)),
  ];
}
