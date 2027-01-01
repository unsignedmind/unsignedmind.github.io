// Farben und Figuren aus dem Shop
import type { CSSProperties } from 'react';
import type { Farben, Ware } from '../data/shop.js';
import { gewaehlt } from '../stand/konto.ts';
import { baueLager } from '../state/lager.ts';

// Figurensatz, den alle Figuren ohne eigenen Satz zeigen
export const aussehenLager = baueLager(() => ({ figuren: 'original' }));

// Legt Brett- und App-Farben über die aus styles/grundlage.css. vorschau ersetzt eine Ware, ohne sie einzustellen.
export function wendeAussehenAn(vorschau?: Ware | null): void {
  const ware = (art: Ware['art']) => (vorschau?.art === art ? vorschau : gewaehlt(art));
  const app = ware('app');
  aussehenLager.setze({ figuren: ware('figuren').id });
  const { style, classList } = document.documentElement;
  for (const [name, wert] of Object.entries({ ...ware('brett').farben, ...app.farben }))
    style.setProperty('--' + name, wert);
  classList.toggle('hell', !!app.hell);
  const meta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta && app.farben) meta.content = app.farben.bg;
}

// Dieselben Farben für ein style-Attribut, für Vorschaubilder neben dem eingestellten Aussehen
export const farbStil = ({ farben = {} }: { farben?: Farben }): CSSProperties =>
  Object.fromEntries(Object.entries(farben).map(([name, wert]) => ['--' + name, wert]));
