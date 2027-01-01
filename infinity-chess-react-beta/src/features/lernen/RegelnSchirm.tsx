// Platzhalter, füllt das Paket, dem dieser Ordner gehört
import { L } from '../../i18n/sprache.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';

export const RegelnSchirm = () => (
  <Bildschirm route="regeln">
    <Kopf titel={L('Anleitung', 'How to play')} />
  </Bildschirm>
);
