import { DU, L, NAME, STUFE } from '../i18n/sprache.js';
import { state } from '../state/zustand.js';

export const farbe = (p) => (p ? L('Dunkel', 'Dark') : L('Hell', 'Light'));

// Name der Seite p in der gezeigten Partie
export const wer = (p) =>
  (state.rueckblick ? state.rueckblick.q : state.partie).o.sp === 1 ? (p ? 'Bot' : DU) : farbe(p);

// Einstellungen einer Partie in Kurzform
export const beschreibe = (o) =>
  o.sp === 2
    ? L('Zu zweit, ', 'Two players, ') + o.n + ' × ' + o.n
    : 'Bot: ' + STUFE[o.level] + ', ' + o.n + ' × ' + o.n;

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
