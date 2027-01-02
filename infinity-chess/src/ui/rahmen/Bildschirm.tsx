import { useRef, type ReactNode } from 'react';
import { FELD, type Route } from '../../state/route.ts';
import { useUeberschriftfokus, useWechselklasse } from './useWechsel.ts';

// Bildschirm außerhalb der unteren Leiste. Er ist nur eingehängt, solange er offen ist.
export function Bildschirm({
  route,
  klasse,
  children,
}: {
  route: Route;
  klasse?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const { klasse: wechsel, onAnimationEnd } = useWechselklasse();
  useUeberschriftfokus(ref, true);
  return (
    <section
      ref={ref}
      id={'s-' + (FELD.includes(route) ? 'feld' : route)}
      className={['bild', klasse, wechsel].filter(Boolean).join(' ')}
      onAnimationEnd={onAnimationEnd}
    >
      {children}
    </section>
  );
}
