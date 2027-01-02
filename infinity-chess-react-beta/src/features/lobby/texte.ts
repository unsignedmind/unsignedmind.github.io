import { L, MODI } from '../../i18n/sprache.ts';
import type { Fehlerart } from '../../online/fehler.ts';
import { LAUFEND_HOECHSTENS } from '../../online/protokoll.ts';
import type { Gegner, Onlinepartie } from '../../state/online.ts';
import type { Groesse, Modus } from '../../state/typen.ts';

// Warum Einladen oder Beitreten nicht ging
export function fehlerText(art: Fehlerart): string {
  switch (art) {
    case 'nicht-verfuegbar':
      return L(
        'Online spielen geht gerade nicht. Prüf deine Verbindung und versuch es noch einmal.',
        'Online play is not available right now. Check your connection and try again.',
      );
    case 'kein-netz':
      return L(
        'Keine Verbindung. Sobald du wieder Netz hast, versuch es noch einmal.',
        'No connection. Try again once you are back online.',
      );
    case 'code-unbekannt':
      return L(
        'Diese Einladung gibt es nicht. Vielleicht stimmt der Code nicht, jemand ist schon beigetreten oder sie wurde zurückgezogen.',
        'There is no such invitation. The code may be wrong, someone may have joined already, or it was withdrawn.',
      );
    case 'code-abgelaufen':
      return L(
        'Diese Einladung ist abgelaufen. Bitte um eine neue.',
        'This invitation has expired. Ask for a new one.',
      );
    case 'schon-besetzt':
      return L(
        'Da war jemand schneller, die Partie hat schon zwei Spieler.',
        'Someone was faster, this game already has two players.',
      );
    case 'eigene-partie':
      return L('Das ist deine eigene Einladung.', 'This is your own invitation.');
    case 'zu-viele-partien':
      return L(
        `Du hast schon ${LAUFEND_HOECHSTENS} laufende Online-Partien. Spiel erst eine zu Ende.`,
        `You already have ${LAUFEND_HOECHSTENS} online games in progress. Finish one first.`,
      );
    case 'version':
      return L(
        'Diese Einladung kommt aus einer anderen Version der App. Ladet beide das neueste Update.',
        'This invitation was made with a different version of the app. Both of you need the latest update.',
      );
    default:
      return L('Das hat nicht geklappt. Versuch es noch einmal.', 'That did not work. Try again.');
  }
}

export const codeFalsch = (): string =>
  L(
    'Der Code hat vier Zeichen. I, L, O, 0 und 1 kommen darin nicht vor.',
    'The code has four characters. It never contains I, L, O, 0 or 1.',
  );

// Name des Gegners. null: noch nicht geladen oder noch nicht da
export const nameVon = (gegner: Gegner | null): string =>
  gegner
    ? (gegner.name ?? L('Gelöschter Spieler', 'Deleted player'))
    : L('Dein Gegner', 'Your opponent');

export const brettText = (n: Groesse): string => `${n}\u00a0×\u00a0${n}`;
export const modusUndBrett = ({ art, n }: { art: Modus; n: Groesse }): string =>
  `${MODI[art][0]}, ${brettText(n)}`;

// Ohne Zeitlimit gilt die lange Frist, siehe anspruchAb in online/protokoll.ts
export const zeitProZug = (zeit: number): string => (zeit ? `${zeit} s` : L('1 Tag', '1 day'));

// Überschrift einer laufenden Partie im Startmenü
export function kartentitel(p: Onlinepartie, abgelaufen: boolean): string {
  const name = nameVon(p.gegner);
  if (p.fehler === 'version') return L('Update nötig', 'Update needed');
  if (p.fehler) return L('Partie prüfen', 'Check this game');
  switch (p.phase) {
    case 'wartet':
      return abgelaufen
        ? L('Einladung abgelaufen', 'Invitation expired')
        : p.netz.kopf.fuer
          ? L('Revanche angeboten', 'Rematch offered')
          : L('Einladung offen', 'Invitation open');
    case 'einkauf':
      return L('Wähl deine Armee', 'Choose your army');
    case 'verdeckt':
      return L('Stell deine Figuren auf', 'Place your pieces');
    case 'gegnerbaut':
      return L(`${name} stellt auf`, `${name} is setting up`);
    case 'behauptet':
      return L('Ergebnis wird geprüft', 'Checking the result');
    case 'ende':
      return L('Partie zu Ende', 'Game over');
    default:
      return p.dran ? L('Du bist am Zug', 'Your turn') : L(`${name} ist am Zug`, `${name} to move`);
  }
}
