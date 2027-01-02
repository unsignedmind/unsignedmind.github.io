import { L } from '../../i18n/sprache.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

// Platzhalter, siehe ONLINE.md
export const OnlineSchirm = () => (
  <Bildschirm route="onlinepartie">
    <Kopf titel={L('Online-Partie', 'Online game')} />
    <p className="leise mittig">{L('Noch nicht verfügbar', 'Not available yet')}</p>
  </Bildschirm>
);
