import { L } from '../../i18n/sprache.ts';
import { useLager } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { meldeAb, waehleName } from './aktionen.ts';
import { Absenden, Fehlerzeile, Feld, Formular } from './Formular.tsx';
import { namenshinweis } from './texte.ts';

// Letzter Schritt nach dem Registrieren oder der ersten Anmeldung mit Google. Erst danach gilt man als angemeldet.
export function BenutzernameSchirm() {
  const email = useLager(anmeldungLager, (z) => z.email);
  const unbestaetigt = useLager(anmeldungLager, (z) => z.anbieter === 'passwort' && !z.bestaetigt);
  return (
    <Bildschirm route="benutzername" klasse="anmeldung">
      <Kopf titel={L('Benutzername', 'Username')} />
      <p className="leise mittig">
        {L(
          'So sehen dich deine Gegner. Der Name lässt sich später nicht mehr ändern.',
          'This is how your opponents see you. You cannot change the name later.',
        )}
      </p>
      <Formular absenden={(w) => void waehleName(w('benutzername'))}>
        <Feld
          id="benutzername"
          text={L('Benutzername', 'Username')}
          hinweis={namenshinweis()}
          maxLength={16}
          autoComplete="off" // sonst merkt sich der Passwortmanager ihn statt der E-Mail
        />
        <Fehlerzeile bei={['name', 'abmelden']} />
        <Absenden aktion="name" text={L('Fertig', 'Done')} />
      </Formular>
      {unbestaetigt && (
        <p className="leise mittig">
          {L(
            `An ${email} ist eine Mail unterwegs. Bestätige dort deine Adresse, wann es dir passt.`,
            `An email is on its way to ${email}. Confirm your address there whenever it suits you.`,
          )}
        </p>
      )}
      <p className="wechsel">
        {L('Falsches Konto?', 'Wrong account?')}{' '}
        <button type="button" className="mehrlink" onClick={() => void meldeAb()}>
          {L('Abmelden', 'Sign out')}
        </button>
      </p>
    </Bildschirm>
  );
}
