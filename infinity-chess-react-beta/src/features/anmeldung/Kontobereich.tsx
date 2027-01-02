import { L } from '../../i18n/sprache.ts';
import { istOnlineVerfuegbar } from '../../online/konfig.ts';
import { geheZu } from '../../router.ts';
import { useLager } from '../../state/hooks.ts';
import { anmeldungLager } from '../../state/online.ts';
import { Pfad } from '../../ui/Svg.tsx';

// Anmeldung und Konto in den Optionen
export function Kontobereich() {
  const { uid, name, stand, email } = useLager(anmeldungLager, (z) => z);
  if (!istOnlineVerfuegbar()) return null;
  const unterzeile = !uid
    ? L('Für Online-Partien und alle deine Geräte', 'For online games and all your devices')
    : stand === 'ohnename'
      ? L('Wähle noch deinen Benutzernamen', 'Choose your username to finish')
      : (email ?? L('Verbinde …', 'Connecting …'));
  return (
    <>
      <h2>{L('Konto', 'Account')}</h2>
      <div className="zeilen" id="kontozeile">
        <button type="button" onClick={() => geheZu(uid ? 'konto' : 'anmelden')}>
          <span>
            <b>{uid ? (name ?? L('Dein Konto', 'Your account')) : L('Anmelden', 'Sign in')}</b>
            <small>{unterzeile}</small>
          </span>
          <Pfad d="M9 5l7 7-7 7" />
        </button>
      </div>
    </>
  );
}
