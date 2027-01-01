import type { Konfettistueck } from './typen.ts';

// Was Aktionen beim Auslösen festlegen, damit es beim Zeichnen feststeht
let nr = 0;
export const naechsteNr = (): number => ++nr;

const FARBEN = ['#ffe14d', '#7fe9e4', '#ffc2d1', '#fffaf2'];
export const wuerfleKonfetti = (): Konfettistueck[] =>
  Array.from({ length: 28 }, (_, i) => ({
    left: Math.random() * 100,
    farbe: FARBEN[i % 4],
    w: Math.random() * 80 - 40,
    d: Math.random() * 900 - 450,
    delay: 0.6 + Math.random() * 3.2,
  }));
