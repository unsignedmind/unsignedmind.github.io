import type { ReactNode, Ref } from 'react';
import { L } from '../../i18n/sprache.ts';
import { geheZurueck } from '../../router.ts';
import { Pfad } from '../Svg.tsx';

// Kopfzeile eines Bildschirms mit „Zurück“. Die Überschrift bekommt beim Öffnen den Fokus.
export const Kopf = ({
  titel,
  unterzeile,
  titelId,
  breit = false,
  rechts,
  ref,
}: {
  titel: ReactNode;
  unterzeile?: ReactNode;
  titelId?: string;
  breit?: boolean;
  rechts?: ReactNode;
  ref?: Ref<HTMLHeadingElement>;
}) => (
  <header className={'kopf' + (breit ? ' breit' : '')}>
    <button
      type="button"
      className="rund"
      data-zu
      aria-label={L('Zurück', 'Back')}
      onClick={geheZurueck}
    >
      <Pfad d="M15 5l-7 7 7 7" />
    </button>
    <h1 tabIndex={-1} id={titelId} ref={ref}>
      {titel}
      {unterzeile !== undefined && <small>{unterzeile}</small>}
    </h1>
    {rechts ?? <span />}
  </header>
);
