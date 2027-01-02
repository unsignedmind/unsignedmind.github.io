import type { Ref } from 'react';
import { Pfad } from '../Svg.tsx';
import { SYMBOLE } from './symbole.ts';
import type { Aktion } from './typen.ts';

// Der key hält den Fokus auf dem Knopf, auch wenn sich die Leiste ändert
export const Aktionsleiste = ({
  aktionen,
  ref,
}: {
  aktionen: readonly Aktion[];
  ref?: Ref<HTMLDivElement>;
}) => (
  // Aufgeben und Remis bekommen ab vier Knöpfen eine eigene Zeile
  <div
    id="aktion"
    ref={ref}
    className={aktionen.length > 3 ? 'voll' : ''}
    hidden={!aktionen.length}
  >
    {aktionen.map(({ id, text, zu, haupt, symbol, tut }) => (
      <button
        key={id}
        type="button"
        id={id}
        className={haupt ? 'haupt' : undefined}
        disabled={zu}
        onClick={tut}
      >
        <Pfad d={SYMBOLE[symbol ?? id]} />
        {text}
      </button>
    ))}
  </div>
);
