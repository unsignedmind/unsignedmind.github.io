import { useState, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { L } from '../../i18n/sprache.ts';
import { Pfad } from '../Svg.tsx';
import type { BlasenInhalt } from './typen.ts';

// Sprechblase unter dem Brett. Sie bleibt immer eingehängt, damit Screenreader neuen Inhalt melden.
// zeigt: Der Knopf, auf den sie zeigt, steht in der Leiste. Wo seine Mitte ist, misst Spielfeld.
export function Blase({
  blase,
  zeigt,
  aufZu,
  ref,
}: {
  blase: BlasenInhalt | null;
  zeigt: boolean;
  aufZu(): void; // nach dem Kreuz
  ref?: Ref<HTMLDivElement>;
}) {
  // Wie in der alten App gilt ohne Blase der letzte Wert weiter. Nach dem Kreuz rückt die Aktionsleiste dadurch nach oben.
  const [platz, setzePlatz] = useState(zeigt);
  if (blase && platz !== zeigt) setzePlatz(zeigt);
  return (
    <div id="rat" ref={ref} hidden={!blase} className={platz ? 'zeigt' : ''}>
      <div role="status">
        {blase && (
          <>
            <b>{blase.titel}</b>
            {blase.text}
            {blase.fuss && <small>{blase.fuss}</small>}
          </>
        )}
      </div>
      <button
        type="button"
        className="rund"
        id="ratzu"
        aria-label={L('Schließen', 'Close')}
        hidden={!blase?.zu}
        onClick={() => {
          // Erst zeichnen: Der Knopf, der den Fokus bekommt, kann bis dahin gesperrt sein
          flushSync(() => blase?.zu?.());
          aufZu();
        }}
      >
        <Pfad d="M6 6l12 12M18 6L6 18" />
      </button>
    </div>
  );
}
