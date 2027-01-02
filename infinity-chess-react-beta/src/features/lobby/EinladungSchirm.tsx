import { L } from '../../i18n/sprache.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

// Platzhalter, siehe ONLINE.md
export const EinladungSchirm = () => (
  <Bildschirm route="einladung">
    <Kopf titel={L('Einladung', 'Invitation')} />
    <p className="leise mittig">{L('Noch nicht verfügbar', 'Not available yet')}</p>
  </Bildschirm>
);
