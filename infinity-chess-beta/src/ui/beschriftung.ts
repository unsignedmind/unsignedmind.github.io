import { botStaerke } from '../data/botelo.js';
import { botVon } from '../data/bots.js';
import { DU, L, NAME, STUFE } from '../i18n/sprache.ts';
import type { Einstellung, Seite, Stellung, Wertung } from '../state/typen.ts';

type Gegner = Partial<Pick<Einstellung, 'sp' | 'elo' | 'online'>>;

export const farbe = (p: Seite): string => (p ? L('Dunkel', 'Dark') : L('Hell', 'Light'));

// Name des Bots oder des Gegners im Netz
const gegnerName = (o: Gegner): string | undefined =>
  o.sp === 3 ? o.online?.gegner : botVon(o)?.name;

// Alte Partien ohne Elo haben keinen Bot mit Namen
export const botName = (o: Gegner): string => gegnerName(o) ?? 'Bot';

// Name der Seite p
export const wer = (o: Gegner, p: Seite): string => (o.sp === 2 ? farbe(p) : p ? botName(o) : DU);

// Der Bot als Satzteil: ein Name braucht keinen Artikel, „Der Bot“ schon. mitte: nicht am Satzanfang.
export const derBot = (o: Gegner, mitte = false): string =>
  gegnerName(o) ?? (mitte ? L('der Bot', 'the bot') : L('Der Bot', 'The bot'));

// Warum die Partie vorzeitig endete, auf wie in der Stellung (engine/regeln.js)
export const vorzeitigText = (o: Gegner, auf: Seite | -1): string =>
  auf !== -1 && o.online?.zeit
    ? auf
      ? derBot(o) + L(' hat zu lange nicht gezogen.', ' took too long to move.')
      : L('Du hast zu lange nicht gezogen.', 'You took too long to move.')
    : auf === -1
      ? o.sp === 1
        ? derBot(o) + L(' hat dein Remis angenommen.', ' accepted your draw offer.')
        : L('Ihr habt euch auf Remis geeinigt.', 'You agreed to a draw.')
      : o.sp !== 2 && !auf
        ? L('Du hast aufgegeben.', 'You resigned.')
        : wer(o, auf) + L(' hat aufgegeben.', ' resigned.');

// Name der Botstärke. STUFE beginnt mit Leicht, Anfänger steht am Ende.
export const stufenName = (o: Pick<Einstellung, 'art' | 'n' | 'elo' | 'level'>): string =>
  STUFE[(Math.min(3, Math.round(botStaerke(o))) + 3) % 4];

// Einstellungen einer Partie in Kurzform
export const beschreibe = (o: Einstellung): string =>
  o.sp !== 1
    ? (o.sp === 3 ? L('Online, ', 'Online, ') : L('Zu zweit, ', 'Two players, ')) +
      `${o.n}\u00a0×\u00a0${o.n}`
    : botName(o) +
      ': ' +
      (o.elo ? o.elo + ' · ' : '') +
      stufenName(o) +
      ', ' +
      `${o.n}\u00a0×\u00a0${o.n}` +
      (o.gewertet ? L(', gewertet', ', rated') : '');

// 24 als +24, -24 mit echtem Minuszeichen
export const mitVorzeichen = (x: number): string => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x);

export const eloText = ({ vor, nach }: Wertung): string =>
  `Elo ${vor} → ${nach} (${mitVorzeichen(nach - vor)})`;

// Meldung zur betrachteten gegnerischen Figur auf Feld s
export function blickText(g: Stellung, s: number): readonly [titel: string, unterzeile: string] {
  const f = Math.abs(g.b[s]);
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
