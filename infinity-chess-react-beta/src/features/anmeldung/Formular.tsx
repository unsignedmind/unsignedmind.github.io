// Teile, aus denen alle Formulare der Anmeldung bestehen. Die Felder verwaltet der Browser, gelesen wird erst beim Absenden:
// So kommen auch Passwortmanager zurecht.
import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { L } from '../../i18n/sprache.ts';
import { useLager } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { formularLager, meldeMitGoogleAn, type Aktion } from './aktionen.ts';
import { fehlertext, passworthinweis } from './texte.ts';

export const Formular = ({
  absenden,
  children,
}: {
  absenden(wert: (name: string) => string): void;
  children: ReactNode;
}) => (
  <form
    className="formular"
    noValidate // geprüft und gemeldet wird in der Sprache der App
    onSubmit={(e) => {
      e.preventDefault();
      const daten = new FormData(e.currentTarget);
      absenden((name) => String(daten.get(name) ?? ''));
    }}
  >
    {children}
  </form>
);

interface Feldangaben extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'name'> {
  id: string; // zugleich der Name im Formular
  text: string;
  hinweis?: string;
  rechts?: ReactNode;
}

export const Feld = ({ id, text, hinweis, rechts, ...mehr }: Feldangaben) => (
  <div className="eingabe">
    <label htmlFor={id}>{text}</label>
    <div>
      <input
        id={id}
        name={id}
        required
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-describedby={hinweis ? id + 'h' : undefined}
        {...mehr}
      />
      {rechts}
    </div>
    {hinweis && (
      <p className="leise" id={id + 'h'}>
        {hinweis}
      </p>
    )}
  </div>
);

// „username“ verbindet die Adresse im Passwortmanager mit dem Passwort
export const Emailfeld = () => {
  const email = useLager(formularLager, (z) => z.email);
  return (
    <Feld
      id="email"
      text={L('E-Mail', 'Email')}
      type="email"
      inputMode="email"
      autoComplete="username"
      defaultValue={email}
    />
  );
};

export function Passwortfeld({
  id = 'passwort',
  text = L('Passwort', 'Password'),
  neu = false,
}: {
  id?: string;
  text?: string;
  neu?: boolean;
}) {
  const [sichtbar, setzeSichtbar] = useState(false);
  return (
    <Feld
      id={id}
      text={text}
      type={sichtbar ? 'text' : 'password'}
      autoComplete={neu ? 'new-password' : 'current-password'}
      hinweis={neu ? passworthinweis() : undefined}
      rechts={
        <button
          type="button"
          className="mehrlink"
          aria-label={
            sichtbar
              ? L('Passwort verbergen', 'Hide password')
              : L('Passwort anzeigen', 'Show password')
          }
          onClick={() => setzeSichtbar(!sichtbar)}
        >
          {sichtbar ? L('Verbergen', 'Hide') : L('Anzeigen', 'Show')}
        </button>
      }
    />
  );
}

// Steht immer da, damit Vorleseprogramme die Änderung melden
export function Fehlerzeile({ bei }: { bei: readonly Aktion[] }) {
  const fehler = useLager(formularLager, (z) => z.fehler);
  const mitGoogle = useLager(anmeldungLager, (z) => z.anbieter === 'google');
  return (
    <p className="formularfehler" role="alert">
      {fehler && bei.includes(fehler.bei) ? fehlertext(fehler.bei, fehler.art, mitGoogle) : ''}
    </p>
  );
}

// aria-disabled statt disabled, sonst verlöre der Knopf den Fokus. Ein zweites Absenden übergeht aktionen.ts.
export function Absenden({
  aktion,
  text,
  klasse = 'haupt',
}: {
  aktion: Aktion;
  text: string;
  klasse?: string;
}) {
  const laeuft = useLager(formularLager, (z) => z.laeuft === aktion);
  return (
    <button type="submit" className={`knopf gross ${klasse}`} aria-disabled={laeuft}>
      {laeuft ? L('Einen Moment …', 'One moment …') : text}
    </button>
  );
}

export const GoogleKnopf = () => (
  <>
    <p className="oder">{L('oder', 'or')}</p>
    <button type="button" className="knopf gross google" onClick={() => void meldeMitGoogleAn()}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#ea4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285f4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#fbbc05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34a853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      {L('Weiter mit Google', 'Continue with Google')}
    </button>
  </>
);

// Zwischen dem Anmelden und der Auskunft, ob es schon einen Benutzernamen gibt
export const Verbinden = () => (
  <p className="leise mittig" role="status">
    {L(
      'Verbinde mit deinem Konto … Dafür brauchst du Internet.',
      'Connecting to your account … This needs internet.',
    )}
  </p>
);
