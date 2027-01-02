import { L } from '../../i18n/sprache.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

// Platzhalter, siehe ONLINE.md
export const BeitretenSchirm = () => (
  <Bildschirm route="beitreten">
    <Kopf titel={L('Code eingeben', 'Enter code')} />
    <p className="leise mittig">{L('Noch nicht verfügbar', 'Not available yet')}</p>
  </Bildschirm>
);
