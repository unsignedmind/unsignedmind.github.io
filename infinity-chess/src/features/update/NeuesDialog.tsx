import { useLayoutEffect, useRef } from 'react';
import { L } from '../../i18n/sprache.ts';
import { dialogLager, schliesse } from '../../state/dialog.ts';
import { useLager } from '../../state/hooks.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { mitAutofokus } from '../../ui/mitAutofokus.ts';
import { Pfad } from '../../ui/Svg.tsx';
import { neuigkeitenLager } from './neuigkeiten.ts';

const zu = () => schliesse('neues');

export function NeuesDialog() {
  const liste = useLager(neuigkeitenLager, (z) => z.liste);
  const offen = useLager(dialogLager, (z) => !!z.offen.neues);
  const ref = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (offen && ref.current) ref.current.scrollTop = 0;
  }, [offen]);
  return (
    <Dialog name="neues" titelId="neut">
      <header>
        <h2 id="neut">{L('Das ist neu', "What's new")}</h2>
        <button
          type="button"
          className="rund"
          id="neux"
          aria-label={L('Schließen', 'Close')}
          onClick={zu}
        >
          <Pfad d="M6 6l12 12M18 6L6 18" />
        </button>
      </header>
      <ul id="neuliste" ref={ref}>
        {liste.map((n) => {
          const [titel, text] = L(n.de, n.en);
          return (
            <li key={n.nr}>
              <b>{titel}</b>
              {text}
            </li>
          );
        })}
      </ul>
      <div className="stapel">
        <button type="button" className="knopf haupt" id="neuzu" ref={mitAutofokus} onClick={zu}>
          {L('Schließen', 'Close')}
        </button>
      </div>
    </Dialog>
  );
}
