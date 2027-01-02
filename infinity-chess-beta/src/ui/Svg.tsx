// Einzige Stelle, an der HTML als Text gesetzt wird. inhalt kommt nur aus Konstanten in data/ und bilder.ts.
import type { SVGProps } from 'react';

interface SvgTextProps extends Omit<SVGProps<SVGSVGElement>, 'className' | 'children' | 'ref'> {
  klasse?: string;
  viewBox: string;
  inhalt: string;
  beschriftung?: string; // ohne sie bleibt das Bild für Screenreader stumm
}

export const SvgText = ({ klasse, viewBox, inhalt, beschriftung, ...mehr }: SvgTextProps) => (
  <svg
    className={klasse}
    viewBox={viewBox}
    {...(beschriftung ? { role: 'img', 'aria-label': beschriftung } : { 'aria-hidden': true })}
    {...mehr}
    dangerouslySetInnerHTML={{ __html: inhalt }}
  />
);

// Liniensymbol auf 24 × 24
export const Pfad = ({
  d,
  klasse = 'ic',
  beschriftung,
}: {
  d: string;
  klasse?: string;
  beschriftung?: string;
}) => (
  <svg
    className={klasse}
    viewBox="0 0 24 24"
    {...(beschriftung ? { role: 'img', 'aria-label': beschriftung } : { 'aria-hidden': true })}
  >
    <path d={d} />
  </svg>
);
