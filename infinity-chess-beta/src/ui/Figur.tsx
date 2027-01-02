import type { CSSProperties } from 'react';
import { FIGUREN } from '../data/figuren.js';
import { useLager } from '../state/hooks.ts';
import type { Modus, Seite } from '../state/typen.ts';
import { aussehenLager } from './aussehen.ts';
import { SvgText } from './Svg.tsx';

// Figur der Art t für Seite p. Mit eigenem Satz bleibt sie so, sonst wechselt sie mit dem eingestellten.
export function Figur({
  t,
  p,
  satz,
  klasse = '',
}: {
  t: number;
  p: Seite;
  satz?: string;
  klasse?: string;
}) {
  const eingestellt = useLager(aussehenLager, (z) => z.figuren);
  return (
    <SvgText
      klasse={`fig ${klasse && klasse + ' '}s${p}`}
      data-t={satz ? undefined : t}
      viewBox="0 0 48 48"
      inhalt={FIGUREN[satz ?? eingestellt][t - 1]}
    />
  );
}

// Figur mit Vorzeichen wie in der Stellung, dunkel negativ
export const figurProps = (x: number): { t: number; p: Seite } => ({
  t: Math.abs(x),
  p: x < 0 ? 1 : 0,
});

// Kleines Brettbild. b: Figuren als {Feld: Art}, dunkel negativ; klassen je Feld, 'q' zeigt ein Fragezeichen
export function MiniBrett({
  n,
  b,
  klassen = {},
  satz,
}: {
  n: number;
  b: Readonly<Record<number, number>>;
  klassen?: Readonly<Record<number, string>>;
  satz?: string;
}) {
  return (
    <div className="mini" style={{ '--n': n } as CSSProperties} aria-hidden="true">
      {Array.from({ length: n * n }, (_, i) => (
        <i key={i} className={(klassen[i] ?? '') + ((Math.trunc(i / n) + (i % n)) % 2 ? '' : ' d')}>
          {b[i] ? <Figur {...figurProps(b[i])} satz={satz} /> : klassen[i] === 'q' && '?'}
        </i>
      ))}
    </div>
  );
}

const MODUSBILD: Readonly<
  Record<Modus, { b: Record<number, number>; klassen?: Record<number, string> }>
> = {
  klassisch: { b: { 1: -4, 3: -1, 5: 2, 7: 3 } },
  zufall: { b: { 0: -2, 2: 4, 4: 1, 5: -1, 6: 3 } },
  armee: { b: { 0: 1, 1: 1, 2: 1, 4: 5, 6: 2, 7: 4, 8: 3 } },
  blind: { b: { 6: 4, 7: 1, 8: 3 }, klassen: { 0: 'q', 1: 'q', 2: 'q' } },
  sonder: { b: { 3: 4, 8: -2 }, klassen: { 0: 'po', 4: 'lo', 7: 'po' } },
};
export const ModusBild = ({ art }: { art: Modus }) => <MiniBrett n={3} {...MODUSBILD[art]} />;
