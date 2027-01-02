import { L } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { useLager } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { registriere } from './aktionen.ts';
import {
  Absenden,
  Emailfeld,
  Fehlerzeile,
  Formular,
  GoogleKnopf,
  Passwortfeld,
  Verbinden,
} from './Formular.tsx';

export function RegistrierenSchirm() {
  const laedt = useLager(anmeldungLager, (z) => z.stand === 'laedt');
  return (
    <Bildschirm route="registrieren" klasse="anmeldung">
      <Kopf titel={L('Konto erstellen', 'Create account')} />
      {laedt ? (
        <Verbinden />
      ) : (
        <>
          <Formular absenden={(w) => void registriere(w('email'), w('passwort'))}>
            <Emailfeld />
            <Passwortfeld neu />
            <Fehlerzeile bei={['registrieren', 'google']} />
            <Absenden aktion="registrieren" text={L('Konto erstellen', 'Create account')} />
          </Formular>
          <GoogleKnopf />
          <p className="wechsel">
            {L('Schon ein Konto?', 'Already have an account?')}{' '}
            <button type="button" className="mehrlink" onClick={() => geheZu('anmelden')}>
              {L('Anmelden', 'Sign in')}
            </button>
          </p>
        </>
      )}
    </Bildschirm>
  );
}
