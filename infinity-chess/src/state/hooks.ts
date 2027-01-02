// Die Verbindung der Lager zu React
import { useSyncExternalStore } from 'react';
import type { Lager } from './lager.ts';
import type { Speicherstand } from './speicher.ts';

// waehle liefert nur vorhandene Referenzen oder einfache Werte, nie neue Objekte oder Listen: Sonst sähe jeder Blick wie
// eine Änderung aus. Abgeleitetes danach berechnen.
export function useLager<T, A>(lager: Lager<T>, waehle: (z: T) => A): A {
  return useSyncExternalStore(lager.abonniere, () => waehle(lager.lies()));
}

export function useStand<T, A>(stand: Speicherstand<T>, waehle: (wert: T) => A): A {
  return useSyncExternalStore(stand.abonniere, () => waehle(stand.lies()));
}
