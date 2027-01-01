import { L } from '../../i18n/sprache.ts';
import { useLager } from '../../state/hooks.ts';
import { aktualisiere, updateLager, verschiebeUpdate } from './update.ts';

// Bleibt eingehängt, damit Screenreader den Hinweis melden, sobald er erscheint
export function UpdateBanner() {
  const hinweis = useLager(updateLager, (z) => z.hinweis);
  const geklickt = useLager(updateLager, (z) => z.geklickt);
  return (
    <div id="neuv" role="status" hidden={!hinweis}>
      <span>{L('Neue Version verfügbar', 'New version available')}</span>
      <button type="button" id="spaeter" onClick={verschiebeUpdate}>
        {L('Später', 'Later')}
      </button>
      <button type="button" id="aktual" onClick={aktualisiere}>
        {geklickt ? L('Moment …', 'One moment …') : L('Aktualisieren', 'Update')}
      </button>
    </div>
  );
}
