import { L } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { useLager } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { meldeAn, uebernimmEmail } from './aktionen.ts';
import {
  Absenden,
  Emailfeld,
  Fehlerzeile,
  Formular,
  GoogleKnopf,
  Passwortfeld,
  Verbinden,
} from './Formular.tsx';

export function AnmeldenSchirm() {
  const laedt = useLager(anmeldungLager, (z) => z.stand === 'laedt');
  return (
    <Bildschirm route="anmelden" klasse="anmeldung">
      <Kopf titel={L('Anmelden', 'Sign in')} />
      {laedt ? (
        <Verbinden />
      ) : (
        <>
          <p className="leise mittig">
            {L(
              'Zum Spielen gegen Freunde brauchst du ein Konto. Es bringt auch Kronen, Partien und Erfolge auf alle deine Geräte.',
              'You need an account to play against friends. It also brings your crowns, games and achievements to all your devices.',
            )}
          </p>
          <Formular absenden={(w) => void meldeAn(w('email'), w('passwort'))}>
            <Emailfeld />
            <Passwortfeld />
            <button
              type="button"
              className="mehrlink"
              onClick={(e) => {
                const feld = e.currentTarget.form?.elements.namedItem('email');
                if (feld instanceof HTMLInputElement) uebernimmEmail(feld.value);
                geheZu('passwort');
              }}
            >
              {L('Passwort vergessen?', 'Forgot your password?')}
            </button>
            <Fehlerzeile bei={['anmelden', 'google']} />
            <Absenden aktion="anmelden" text={L('Anmelden', 'Sign in')} />
          </Formular>
          <GoogleKnopf />
          <p className="wechsel">
            {L('Noch kein Konto?', 'No account yet?')}{' '}
            <button type="button" className="mehrlink" onClick={() => geheZu('registrieren')}>
              {L('Konto erstellen', 'Create account')}
            </button>
          </p>
        </>
      )}
    </Bildschirm>
  );
}
