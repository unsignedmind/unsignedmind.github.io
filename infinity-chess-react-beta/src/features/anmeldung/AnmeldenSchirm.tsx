import { L } from '../../i18n/sprache.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

// Platzhalter, siehe ONLINE.md
export const AnmeldenSchirm = () => (
  <Bildschirm route="anmelden">
    <Kopf titel={L('Anmelden', 'Sign in')} />
    <p className="leise mittig">{L('Noch nicht verfügbar', 'Not available yet')}</p>
  </Bildschirm>
);
