import { botStaerke } from '../data/botelo.js';
import { DU, L, NAME, STUFE } from '../i18n/sprache.js';
import { state } from '../state/zustand.js';

export const farbe = (p) => (p ? L('Dunkel', 'Dark') : L('Hell', 'Light'));

// Name der Seite p in der gezeigten Partie
export const wer = (p) =>
  (state.rueckblick ? state.rueckblick.q : state.partie).o.sp === 1 ? (p ? 'Bot' : DU) : farbe(p);

// Warum die Partie vorzeitig endete, auf wie in der Stellung (engine/regeln.js)
export const vorzeitigText = (auf) =>
  auf < 0
    ? wer(1) === 'Bot'
      ? L('Der Bot hat dein Remis angenommen.', 'The bot accepted your draw offer.')
      : L('Ihr habt euch auf Remis geeinigt.', 'You agreed to a draw.')
    : wer(auf) === DU
      ? L('Du hast aufgegeben.', 'You resigned.')
      : wer(auf) + L(' hat aufgegeben.', ' resigned.');

// Name der Botstärke. STUFE beginnt mit Leicht, Anfänger steht am Ende.
export const stufenName = (o) => STUFE[(Math.min(3, Math.round(botStaerke(o))) + 3) % 4];

// Einstellungen einer Partie in Kurzform
export const beschreibe = (o) =>
  o.sp === 2
    ? L('Zu zweit, ', 'Two players, ') + o.n + ' × ' + o.n
    : 'Bot: ' +
      (o.elo ? o.elo + ' · ' : '') +
      stufenName(o) +
      ', ' +
      o.n +
      ' × ' +
      o.n +
      (o.gewertet ? L(', gewertet', ', rated') : '');

// 24 als +24, -24 mit echtem Minuszeichen
export const mitVorzeichen = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x);

export const eloText = ({ vor, nach }) => `Elo ${vor} → ${nach} (${mitVorzeichen(nach - vor)})`;

// Meldung zur betrachteten gegnerischen Figur
export function blickText(g) {
  const f = Math.abs(g.b[state.blick]);
  return [
    L(
      (f === 5 ? 'Gegnerische ' : 'Gegnerischer ') + NAME[f],
      "Opponent's " + NAME[f].toLowerCase(),
    ),
    f === 1
      ? L(
          'Violett: dort schlägt er. Punkt: dorthin zieht er.',
          'Purple: it captures there. Dot: it moves there.',
        )
      : L(
          `Violett: Felder, die ${f === 5 ? 'sie' : 'er'} erreicht`,
          'Purple: squares it can reach',
        ),
  ];
}
