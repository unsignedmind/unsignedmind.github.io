import { useEffect, useState, type AnimationEvent, type RefObject } from 'react';
import { useLager } from '../../state/hooks.ts';
import { routeLager } from '../../state/route.ts';

// Klasse für die Animation beim Wechsel. Danach verschwindet sie, sonst störte sie das Overlay und klebende Leisten.
export function useWechselklasse(): {
  klasse: string;
  onAnimationEnd(e: AnimationEvent): void;
} {
  const nr = useLager(routeLager, (z) => z.nr);
  const richtung = useLager(routeLager, (z) => z.richtung);
  const [fertig, setzeFertig] = useState(0);
  return {
    klasse: richtung && fertig !== nr ? richtung : '',
    onAnimationEnd: (e) => {
      if (e.target === e.currentTarget) setzeFertig(nr);
    },
  };
}

// Nach jedem Wechsel nach oben scrollen und die Überschrift in el fokussieren, solange el zu sehen ist
export function useUeberschriftfokus(el: RefObject<HTMLElement | null>, offen: boolean): void {
  const nr = useLager(routeLager, (z) => z.nr);
  const fokus = useLager(routeLager, (z) => z.fokus);
  useEffect(() => {
    if (!offen) return;
    scrollTo(0, 0);
    if (fokus) el.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [el, offen, nr, fokus]);
}
