import { L } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { useLager } from '../../state/hooks.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { formularLager, schickePasswortMail } from './aktionen.ts';
import { Absenden, Emailfeld, Fehlerzeile, Formular } from './Formular.tsx';

export function PasswortSchirm() {
  const email = useLager(formularLager, (z) => z.email);
  const fertig = useLager(formularLager, (z) => z.fertig === 'vergessen');
  return (
    <Bildschirm route="passwort" klasse="anmeldung">
      <Kopf titel={L('Passwort vergessen', 'Forgot password')} />
      <div role="status">
        {fertig && (
          <p className="block">
            {L(
              `Gibt es ein Konto mit ${email}, ist eine Mail unterwegs. Über den Link darin legst du ein neues Passwort fest. Sieh auch im Spam-Ordner nach.`,
              `If there is an account for ${email}, an email is on its way. Use the link in it to set a new password. Check your spam folder too.`,
            )}
          </p>
        )}
      </div>
      {fertig ? (
        <button type="button" className="knopf haupt gross" onClick={() => geheZu('anmelden')}>
          {L('Zur Anmeldung', 'Back to sign in')}
        </button>
      ) : (
        <>
          <p className="leise mittig">
            {L(
              'Wir schicken dir einen Link, über den du ein neues Passwort festlegst.',
              'We will send you a link to set a new password.',
            )}
          </p>
          <Formular absenden={(w) => void schickePasswortMail(w('email'))}>
            <Emailfeld />
            <Fehlerzeile bei={['vergessen']} />
            <Absenden aktion="vergessen" text={L('Link schicken', 'Send link')} />
          </Formular>
        </>
      )}
    </Bildschirm>
  );
}
