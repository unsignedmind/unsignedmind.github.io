// Was Tabs, einzelne Bereiche und die untere Leiste miteinander teilen
import { baueLager } from '../../state/lager.ts';
import type { Tab } from '../../state/route.ts';

// Stelle auf der Bahn, beim Wischen auch zwischen zwei Bereichen
export const bahnLager = baueLager(() => ({ p: 0 }));

const elemente = new Map<Tab, HTMLElement>();

export function merkeTab(route: Tab, el: HTMLElement): () => void {
  elemente.set(route, el);
  return () => {
    elemente.delete(route);
  };
}

// Scrollt einen Bereich nach oben, ohne weich sofort
export const scrolleTabNachOben = (route: Tab, weich = true): void =>
  elemente.get(route)?.scrollTo({ top: 0, behavior: weich ? 'smooth' : 'instant' });
