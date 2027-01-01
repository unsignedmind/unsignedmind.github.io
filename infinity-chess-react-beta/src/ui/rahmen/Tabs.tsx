// Die fünf Bereiche liegen nebeneinander auf einer Bahn, das Wischen zur Seite übernimmt Embla. Es legt sich zu Beginn auf
// eine Richtung fest, senkrecht scrollt der Browser jeden Bereich selbst.
import EmblaCarousel, { type EmblaCarouselType } from 'embla-carousel';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { geheZu } from '../../router.ts';
import { useLager } from '../../state/hooks.ts';
import { istTab, routeLager, TABS, wurzel } from '../../state/route.ts';
import { bahnLager } from './bahn.ts';
import { useWechselklasse } from './useWechsel.ts';

const stelle = (): number => TABS.indexOf(routeLager.lies().tab);

// children sind die fünf <Tab> in der Reihenfolge von TABS. Embla setzt die Verschiebung auf #bahn, React dort nie style.
export function Tabs({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const bahn = useRef<EmblaCarouselType | null>(null);
  const route = useLager(routeLager, (z) => z.route);
  const nr = useLager(routeLager, (z) => z.nr);
  const offen = istTab(route);
  const { klasse, onAnimationEnd } = useWechselklasse();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sichtbar = () => !el.hidden;
    const embla = EmblaCarousel(el, {
      align: 'start',
      containScroll: false,
      watchFocus: false,
      watchResize: sichtbar,
      watchSlides: false,
      startIndex: stelle(),
    });
    embla.on('scroll', () => {
      if (!sichtbar()) return;
      const p = embla.scrollProgress() * (TABS.length - 1);
      bahnLager.setze({ p: Math.min(TABS.length - 1, Math.max(0, p)) });
    });
    embla.on('select', () => {
      const neu = TABS[embla.selectedScrollSnap()];
      if (sichtbar() && neu !== routeLager.lies().route) geheZu(neu);
    });
    bahn.current = embla;
    return () => {
      bahn.current = null;
      embla.destroy();
    };
  }, []);

  // Die Bahn folgt der Route
  useLayoutEffect(() => {
    const { route, vorher, fokus } = routeLager.lies();
    if (!route) return;
    if (!istTab(route)) return bahnLager.setze({ p: TABS.indexOf(wurzel(route)) });
    if (fokus && vorher && istTab(vorher))
      bahn.current?.scrollTo(stelle(), matchMedia('(prefers-reduced-motion: reduce)').matches);
    else {
      bahn.current?.reInit({ startIndex: stelle() }); // war ausgeblendet und hatte keine Breite
      bahnLager.setze({ p: stelle() });
    }
  }, [nr]);

  return (
    <main id="tabs" ref={ref} hidden={!offen} className={klasse} onAnimationEnd={onAnimationEnd}>
      <div id="bahn">{children}</div>
    </main>
  );
}
