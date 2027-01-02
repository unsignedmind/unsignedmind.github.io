import { L } from '../../i18n/sprache.ts';
import { dialogLager, schliesse, type Dialogname } from '../../state/dialog.ts';
import { useLager } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { aenderePasswort, formularLager, loescheKonto, schickePasswortMail } from './aktionen.ts';
import { Absenden, Fehlerzeile, Formular, Passwortfeld } from './Formular.tsx';

const Abbrechen = ({ name }: { name: Dialogname }) => (
  <button type="button" className="knopf gross" onClick={() => schliesse(name)}>
    {L('Abbrechen', 'Cancel')}
  </button>
);

// Sagt dem Passwortmanager, zu welchem Konto das Passwort gehört
const Kontoadresse = ({ email }: { email: string }) => (
  <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
);

// Die Formulare sind nur da, solange der Dialog offen ist: Passwörter bleiben nicht im Feld stehen
export function PasswortDialog() {
  const offen = useLager(dialogLager, (z) => !!z.offen.passwortneu);
  const email = useLager(anmeldungLager, (z) => z.email) ?? '';
  const unterwegs = useLager(formularLager, (z) => z.fertig === 'vergessen');
  return (
    <Dialog name="passwortneu" titelId="pt" klasse="anmeldung">
      <h2 id="pt">{L('Passwort ändern', 'Change password')}</h2>
      {offen && (
        <Formular absenden={(w) => void aenderePasswort(w('altes'), w('neues'))}>
          <Kontoadresse email={email} />
          <Passwortfeld id="altes" text={L('Bisheriges Passwort', 'Current password')} />
          <button
            type="button"
            className="mehrlink"
            onClick={() => void schickePasswortMail(email)}
          >
            {L('Passwort vergessen?', 'Forgot your password?')}
          </button>
          <p className="leise" role="status" hidden={!unterwegs}>
            {unterwegs &&
              L(
                `Eine Mail an ${email} ist unterwegs. Über den Link darin legst du ein neues Passwort fest.`,
                `An email to ${email} is on its way. Use the link in it to set a new password.`,
              )}
          </p>
          <Passwortfeld id="neues" text={L('Neues Passwort', 'New password')} neu />
          <Fehlerzeile bei={['passwort', 'vergessen']} />
          <div className="stapel">
            <Absenden aktion="passwort" text={L('Passwort ändern', 'Change password')} />
            <Abbrechen name="passwortneu" />
          </div>
        </Formular>
      )}
    </Dialog>
  );
}

export function LoeschenDialog() {
  const offen = useLager(dialogLager, (z) => !!z.offen.kontoloeschen);
  const email = useLager(anmeldungLager, (z) => z.email) ?? '';
  const mitGoogle = useLager(anmeldungLager, (z) => z.anbieter === 'google');
  return (
    <Dialog name="kontoloeschen" titelId="lt" klasse="anmeldung">
      <h2 id="lt">{L('Konto löschen?', 'Delete account?')}</h2>
      <p>
        {L('Das löscht für immer, auf allen Geräten:', 'This deletes forever, on all devices:')}
      </p>
      <ul>
        <li>{L('deinen Benutzernamen und die Anmeldung', 'your username and sign-in')}</li>
        <li>
          {L('Online-Elo und Bot-Elo, Kronen und Partien', 'online and bot Elo, crowns and games')}
        </li>
        <li>
          {L('Erfolge, Rätsel und Lernfortschritt', 'achievements, puzzles and learning progress')}
        </li>
      </ul>
      <p>
        {L(
          'Laufende Online-Partien gibst du damit auf.',
          'You resign any online games still in progress.',
        )}
      </p>
      {offen && (
        <Formular absenden={(w) => void loescheKonto(mitGoogle ? null : w('bestaetigung'))}>
          {mitGoogle ? (
            <p>
              {L(
                'Zur Bestätigung meldest du dich noch einmal mit ',
                'To confirm, sign in to Google again with ',
              )}
              <b>{email}</b>
              {L(
                ' bei Google an. Danach wird das Konto sofort gelöscht.',
                '. The account is then deleted right away.',
              )}
            </p>
          ) : (
            <>
              <Kontoadresse email={email} />
              <Passwortfeld
                id="bestaetigung"
                text={L('Passwort zur Bestätigung', 'Password to confirm')}
              />
            </>
          )}
          <Fehlerzeile bei={['loeschen']} />
          <div className="stapel">
            <Absenden
              aktion="loeschen"
              klasse="gefahr"
              text={
                mitGoogle
                  ? L('Mit Google bestätigen und löschen', 'Confirm with Google and delete')
                  : L('Endgültig löschen', 'Delete forever')
              }
            />
            <Abbrechen name="kontoloeschen" />
          </div>
        </Formular>
      )}
    </Dialog>
  );
}
