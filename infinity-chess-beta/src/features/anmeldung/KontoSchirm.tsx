import { L } from '../../i18n/sprache.ts';
import { geheZu } from '../../router.ts';
import { useLager } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Pfad } from '../../ui/Svg.tsx';
import { formularLager, meldeAb, oeffneKontodialog, schickeBestaetigung } from './aktionen.ts';
import { Fehlerzeile, Verbinden } from './Formular.tsx';
import { LoeschenDialog, PasswortDialog } from './Kontodialoge.tsx';

function Kontodaten() {
  const { name, email, anbieter, bestaetigt } = useLager(anmeldungLager, (z) => z);
  const geschickt = useLager(formularLager, (z) => z.fertig === 'bestaetigung');
  const google = anbieter === 'google';
  const unbestaetigt = !google && !bestaetigt;
  return (
    <div className="zeilen">
      <div>
        <span>
          <small>{L('Benutzername', 'Username')}</small>
          <b>{name ?? L('Noch nicht gewählt', 'Not chosen yet')}</b>
        </span>
        {!name && (
          <button type="button" className="mehrlink" onClick={() => geheZu('benutzername')}>
            {L('Wählen', 'Choose')}
          </button>
        )}
      </div>
      <div>
        <span>
          <small>{L('E-Mail', 'Email')}</small>
          <b>{email}</b>
          {unbestaetigt && (
            <small role="status">
              {geschickt
                ? L('Mail ist unterwegs, sieh auch im Spam nach', 'Email sent, check spam too')
                : L('Noch nicht bestätigt', 'Not confirmed yet')}
            </small>
          )}
        </span>
        {unbestaetigt && !geschickt && (
          <button type="button" className="mehrlink" onClick={() => void schickeBestaetigung()}>
            {L('Mail schicken', 'Send email')}
          </button>
        )}
      </div>
      <div>
        <span>
          <small>{L('Anmeldung', 'Sign-in')}</small>
          <b>{google ? 'Google' : L('E-Mail und Passwort', 'Email and password')}</b>
        </span>
      </div>
      {google ? (
        <div>
          <small>
            {L('Dein Passwort änderst du bei Google.', 'You change your password at Google.')}
          </small>
        </div>
      ) : (
        <button type="button" onClick={() => oeffneKontodialog('passwortneu')}>
          <b>{L('Passwort ändern', 'Change password')}</b>
          <Pfad d="M9 5l7 7-7 7" />
        </button>
      )}
    </div>
  );
}

export function KontoSchirm() {
  const laedt = useLager(anmeldungLager, (z) => z.stand === 'laedt');
  const meldetAb = useLager(formularLager, (z) => z.laeuft === 'abmelden');
  const geaendert = useLager(formularLager, (z) => z.fertig === 'passwort');
  return (
    <Bildschirm route="konto" klasse="anmeldung">
      <Kopf titel={L('Konto', 'Account')} />
      {laedt ? (
        <Verbinden />
      ) : (
        <>
          <Kontodaten />
          <Fehlerzeile bei={['bestaetigung']} />
          <p className="leise" role="status">
            {geaendert
              ? L('Dein Passwort ist geändert.', 'Your password has been changed.')
              : L('Deine Gegner sehen deinen Benutzernamen.', 'Your opponents see your username.')}
          </p>
          <h2>{L('Auf allen Geräten', 'On all devices')}</h2>
          <p className="block">
            {L(
              'Kronen, Partien, Online-Elo und Bot-Elo, Erfolge, Rätsel und Lernfortschritt liegen in deinem Konto.',
              'Crowns, games, online and bot Elo, achievements, puzzles and learning progress are kept in your account.',
            )}
          </p>
          <h2>{L('Abmelden', 'Sign out')}</h2>
          <p className="leise">
            {L(
              'Alles bleibt in deinem Konto. Melde dich wieder an, um weiterzumachen.',
              'Everything stays in your account. Sign in again to continue.',
            )}
          </p>
          <Fehlerzeile bei={['abmelden']} />
          <button
            type="button"
            className="knopf gross"
            aria-disabled={meldetAb}
            onClick={() => void meldeAb()}
          >
            {meldetAb
              ? L('Sichere noch alles …', 'Saving everything …')
              : L('Abmelden', 'Sign out')}
          </button>
          <button
            type="button"
            className="mehrlink loeschen"
            onClick={() => oeffneKontodialog('kontoloeschen')}
          >
            {L('Konto löschen', 'Delete account')}
          </button>
        </>
      )}
      {/* Außerhalb: Beim Löschen steht der Stand zwischendurch auf „laedt“ */}
      <PasswortDialog />
      <LoeschenDialog />
    </Bildschirm>
  );
}
