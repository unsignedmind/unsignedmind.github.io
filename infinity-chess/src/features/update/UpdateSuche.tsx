import { L } from '../../i18n/sprache.ts';
import { useLager } from '../../state/hooks.ts';
import { sucheUpdate, updateLager, type Suchmeldung } from './update.ts';

const text = (meldung: Suchmeldung | null): string =>
  meldung
    ? {
        sucht: L('Suche …', 'Checking …'),
        gesperrt: L('Gerade nicht möglich', 'Not possible right now'),
        offline: L('Keine Verbindung', 'No connection'),
        gefunden: L('Neue Version gefunden', 'New version found'),
        laedt: L('Neue Version wird geladen', 'Downloading new version'),
        aktuell: L('Du hast die neueste Version', 'You have the latest version'),
      }[meldung]
    : L('Nach Updates suchen', 'Check for updates');

// Knopf in den Optionen, zeigt auch das Ergebnis der Suche
export function UpdateSuche() {
  const moeglich = useLager(updateLager, (z) => z.moeglich);
  const meldung = useLager(updateLager, (z) => z.meldung);
  return (
    <button
      type="button"
      className="knopf haupt"
      id="updsuch"
      hidden={!moeglich}
      onClick={sucheUpdate}
    >
      {text(meldung)}
    </button>
  );
}
