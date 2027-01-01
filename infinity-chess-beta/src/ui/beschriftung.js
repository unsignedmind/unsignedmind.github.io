import { botStaerke } from '../data/botelo.js';
import { botVon } from '../data/bots.js';
import { DU, L, NAME, STUFE } from '../i18n/sprache.js';
import { state } from '../state/zustand.js';

export const farbe = (p) => (p ? L('Dunkel', 'Dark') : L('Hell', 'Light'));

// Name der Seite p in der gezeigten Partie
const einstellungen = () => (state.rueckblick ? state.rueckblick.q : state.partie).o;
export const wer = (p) => {
  const o = einstellungen();
  return o.sp === 2 ? farbe(p) : p ? botName(o) : DU;
};

// Alte Partien ohne Elo haben keinen Bot mit Namen
export const botName = (o) => botVon(o)?.name ?? 'Bot';

// Der Bot als Satzteil: ein Name braucht keinen Artikel, „Der Bot“ schon. mitte: nicht am Satzanfang.
export const derBot = (mitte) =>
  botVon(einstellungen())?.name ?? (mitte ? L('der Bot', 'the bot') : L('Der Bot', 'The bot'));

// Warum die Partie vorzeitig endete, auf wie in der Stellung (engine/regeln.js)
export const vorzeitigText = (auf) =>
  auf < 0
    ? einstellungen().sp === 1
      ? derBot() + L(' hat dein Remis angenommen.', ' accepted your draw offer.')
      : L('Ihr habt euch auf Remis geeinigt.', 'You agreed to a draw.')
    : wer(auf) === DU
      ? L('Du hast aufgegeben.', 'You resigned.')
      : wer(auf) + L(' hat aufgegeben.', ' resigned.');

// Name der Botstärke. STUFE beginnt mit Leicht, Anfänger steht am Ende.
export const stufenName = (o) => STUFE[(Math.min(3, Math.round(botStaerke(o))) + 3) % 4];

// Einstellungen einer Partie in Kurzform
export const beschreibe = (o) =>
  o.sp === 2
    ? L('Zu zweit, ', 'Two players, ') + `${o.n}\u00a0×\u00a0${o.n}`
    : botName(o) +
      ': ' +
      (o.elo ? o.elo + ' · ' : '') +
      stufenName(o) +
      ', ' +
      `${o.n}\u00a0×\u00a0${o.n}` +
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
