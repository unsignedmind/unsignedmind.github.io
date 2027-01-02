import { L } from '../../i18n/sprache.ts';
import { archiv } from '../../stand/archiv.ts';
import { useStand } from '../../state/hooks.ts';
import { Bildschirm } from '../../ui/rahmen/Bildschirm.tsx';
import { Kopf } from '../../ui/rahmen/Kopf.tsx';
import { Partienliste } from './PartieKarte.tsx';

// Bildschirm „Vergangene Partien“
export function PartienSchirm() {
  const partien = useStand(archiv, (l) => l);
  return (
    <Bildschirm route="partien">
      <Kopf titel={L('Vergangene Partien', 'Past games')} />
      <p className="leise mittig">
        {L('Tippe eine Partie an, um sie zu analysieren.', 'Tap a game to review it.')}
      </p>
      <div id="pliste">
        <Partienliste partien={partien} />
      </div>
      <p className="leise">
        {L(
          'Gespeichert werden die letzten 60 Partien auf diesem Gerät.',
          'The last 60 games are stored on this device.',
        )}
      </p>
    </Bildschirm>
  );
}
