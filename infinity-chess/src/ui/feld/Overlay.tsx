import { useContext, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Konfettistueck } from '../../state/typen.ts';
import { FeldStehtSchon } from './kontext.ts';

// Über dem Brett: Partieende, Übergabe im Blind-Modus, gelöstes Rätsel
export function Overlay({
  klasse,
  bild,
  titel,
  text,
  knoepfe,
  konfetti = [],
}: {
  klasse: 'decke' | 'sieg' | 'verloren' | 'remis';
  bild?: ReactNode;
  titel: string;
  text?: ReactNode;
  knoepfe: readonly { text: string; tut(): void; haupt?: boolean }[];
  konfetti?: readonly Konfettistueck[];
}) {
  const ueberschrift = useRef<HTMLHeadingElement>(null);
  const feldStehtSchon = useContext(FeldStehtSchon);
  // Erscheint es während des Spiels, geht der Fokus dorthin. War es beim Öffnen des Bildschirms schon da, bekommt ihn
  // dessen Überschrift.
  useEffect(() => {
    if (feldStehtSchon.current) ueberschrift.current?.focus({ preventScroll: true });
  }, [feldStehtSchon]);
  return (
    <div id="aus" className={klasse}>
      <div id="konfetti" aria-hidden="true">
        {konfetti.map((k, i) => (
          <i
            key={i}
            style={
              {
                left: k.left + '%',
                background: k.farbe,
                '--w': k.w + 'px',
                '--d': k.d + 'deg',
                animationDelay: k.delay + 's',
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="karte">
        <div id="ausbild">{bild}</div>
        <h2 id="austitel" ref={ueberschrift} tabIndex={-1}>
          {titel}
        </h2>
        <p id="austext">{text}</p>
        <div className="kn" id="ausknopf">
          {knoepfe.map((k) => (
            <button
              key={k.text}
              type="button"
              className={'knopf' + (k.haupt ? ' haupt' : '')}
              onClick={k.tut}
            >
              {k.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
