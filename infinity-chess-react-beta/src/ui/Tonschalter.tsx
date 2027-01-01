import { L } from '../i18n/sprache.ts';
import { erkenneSystem } from '../lib/geraet.js';
import { schalteTon, spiele, useTon } from './ton.ts';

// Schalter „Ton“ in den Optionen der App und im Dialog während der Partie
export function Tonschalter({ text, klein }: { text?: string; klein?: string }) {
  const an = useTon();
  // Nur iPhone und iPad schalten auch das Spiel stumm
  const lautlos = erkenneSystem(navigator.userAgent, navigator.maxTouchPoints) === 'ios';
  return (
    <label className="schalter">
      <span>
        {text ?? L('Ton', 'Sound')}
        {klein && <small>{klein}</small>}
        {lautlos && (
          <small data-lautlos>
            {L(
              'Auf lautlos gestellt bleibt auch das Spiel stumm',
              'In silent mode the game stays silent too',
            )}
          </small>
        )}
      </span>
      <input
        type="checkbox"
        data-ton
        checked={an}
        onChange={(e) => {
          schalteTon(e.target.checked);
          spiele('setzen'); // gleich hören, was an ist
        }}
      />
    </label>
  );
}
