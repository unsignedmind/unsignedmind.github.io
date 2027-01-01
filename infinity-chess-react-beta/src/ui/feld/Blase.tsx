import type { Ref } from 'react';
import { L } from '../../i18n/sprache.ts';
import { Pfad } from '../Svg.tsx';
import type { BlasenInhalt } from './typen.ts';

// Sprechblase unter dem Brett. Sie bleibt immer eingehängt, damit Screenreader neuen Inhalt melden.
// zeigt: Der Knopf, auf den sie zeigt, steht in der Leiste. Wo seine Mitte ist, misst Spielfeld.
export const Blase = ({
  blase,
  zeigt,
  aufZu,
  ref,
}: {
  blase: BlasenInhalt | null;
  zeigt: boolean;
  aufZu(): void; // nach dem Kreuz
  ref?: Ref<HTMLDivElement>;
}) => (
  <div id="rat" ref={ref} hidden={!blase} className={zeigt ? 'zeigt' : ''}>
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
        blase?.zu?.();
        aufZu();
      }}
    >
      <Pfad d="M6 6l12 12M18 6L6 18" />
    </button>
  </div>
);
