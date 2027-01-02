import { useEffect, useRef, type ReactNode } from 'react';
import { useLager } from '../../state/hooks.ts';
import { routeLager, type Tab as Tabroute } from '../../state/route.ts';
import { merkeTab } from './bahn.ts';
import { useUeberschriftfokus } from './useWechsel.ts';

// Bereich der unteren Leiste. Er bleibt immer eingehängt und behält so seinen Scrollstand.
export function Tab({ route, children }: { route: Tabroute; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const vorn = useLager(routeLager, (z) => z.tab === route);
  const offen = useLager(routeLager, (z) => z.route === route);
  useUeberschriftfokus(ref, offen);
  useEffect(() => (ref.current ? merkeTab(route, ref.current) : undefined), [route]);
  return (
    // Die Nachbarn sind nicht zu sehen und sollen auch keinen Fokus bekommen
    <section ref={ref} className="tab" id={'s-' + route} inert={!vorn}>
      {children}
    </section>
  );
}
