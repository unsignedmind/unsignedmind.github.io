import { L } from '../../i18n/sprache.ts';
import type { Fehlerart } from '../../online/fehler.ts';
import { PASSWORT_MINDESTENS, type Aktion } from './aktionen.ts';

export const passworthinweis = (): string =>
  L(`Mindestens ${PASSWORT_MINDESTENS} Zeichen`, `At least ${PASSWORT_MINDESTENS} characters`);
export const namenshinweis = (): string =>
  L(
    '3 bis 16 Zeichen: Buchstaben, Ziffern, _ und -',
    '3 to 16 characters: letters, digits, _ and -',
  );

function falscheDaten(bei: Aktion, mitGoogle: boolean): string {
  if (bei === 'loeschen' && mitGoogle)
    return L('Das war ein anderes Google-Konto.', 'That was a different Google account.');
  if (bei === 'loeschen' || bei === 'passwort')
    return L('Das Passwort stimmt nicht.', 'The password is incorrect.');
  if (bei === 'google')
    return L('Mit diesem Google-Konto geht es nicht.', 'This Google account does not work.');
  return L(
    'E-Mail oder Passwort stimmt nicht. Hast du dein Konto mit Google erstellt, melde dich auch mit Google an.',
    'Email or password is incorrect. If you created your account with Google, sign in with Google.',
  );
}

export function fehlertext(bei: Aktion, art: Fehlerart, mitGoogle = false): string {
  switch (art) {
    case 'falsche-daten':
      return falscheDaten(bei, mitGoogle);
    case 'email-ungueltig':
      return L('Das ist keine gültige E-Mail-Adresse.', 'That is not a valid email address.');
    case 'email-vergeben':
      return bei === 'google'
        ? L(
            'Zu dieser Adresse gibt es schon ein Konto mit Passwort. Melde dich damit an.',
            'There is already an account with a password for this address. Sign in with that.',
          )
        : L(
            'Mit dieser Adresse geht das nicht. Hast du schon ein Konto? Dann melde dich an.',
            'This address cannot be used. Already have an account? Then sign in.',
          );
    case 'passwort-schwach':
      return L(
        `Das Passwort ist zu einfach. Nimm mindestens ${PASSWORT_MINDESTENS} Zeichen.`,
        `The password is too weak. Use at least ${PASSWORT_MINDESTENS} characters.`,
      );
    case 'zu-viele-versuche':
      return L(
        'Zu viele Versuche. Warte ein paar Minuten.',
        'Too many attempts. Wait a few minutes.',
      );
    case 'fenster-zu':
      return L(
        'Das Google-Fenster wurde geschlossen oder blockiert. Versuche es noch einmal.',
        'The Google window was closed or blocked. Please try again.',
      );
    case 'neu-anmelden':
      return L(
        'Deine Anmeldung ist zu lange her. Versuche es noch einmal.',
        'You signed in too long ago. Please try again.',
      );
    case 'name-ungueltig':
      return L(
        'Dieser Name geht nicht. Nimm 3 bis 16 Buchstaben, Ziffern, _ oder -.',
        'This name does not work. Use 3 to 16 letters, digits, _ or -.',
      );
    case 'name-vergeben':
      return L('Dieser Name ist schon vergeben.', 'This name is already taken.');
    case 'kein-netz':
      return L(
        'Keine Verbindung. Prüfe dein Internet und versuche es noch einmal.',
        'No connection. Check your internet and try again.',
      );
    case 'nicht-verfuegbar':
      return L(
        'Online ist gerade nicht erreichbar. Versuche es später noch einmal.',
        'Online is not available right now. Please try again later.',
      );
    default:
      return bei === 'loeschen'
        ? L(
            'Das Löschen ist nicht ganz durchgegangen. Versuche es noch einmal.',
            'Deleting did not complete. Please try again.',
          )
        : L(
            'Das hat nicht geklappt. Versuche es noch einmal.',
            'That did not work. Please try again.',
          );
  }
}
