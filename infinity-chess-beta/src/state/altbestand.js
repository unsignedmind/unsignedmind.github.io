import * as engine from '../engine/index.js';
import { lies, SCHLUESSEL } from './speicher.js';
import { state } from './zustand.js';

// Spielstände der ersten Fassung (nur Klassisch, 5x5) in das heutige Format umwandeln
export function wandleAltenStand(a) {
  try {
    if (!a) a = lies(SCHLUESSEL.ersteFassung);
    if (!a || !a.g || a.g.b.length !== 25) return null;
    const g = (x) => ({
      f: engine.feld(5),
      b: x.b,
      turn: x.turn,
      start: x.start,
      hand: x.hand.map((h) => [0, h[1], h[2], h[3], h[4], 0]),
      max: x.start ? [6, 5] : [5, 6],
      quiet: x.quiet,
      blind: false,
    });
    const hist = (a.hist || []).map((h) => ({ g: g(h.g), letzt: h.letzt, weg: h.weg || [[], []] })),
      neu = {
        ...state.partie,
        g: g(a.g),
        hist,
        letzt: a.letzt,
        weg: a.weg || [[], []],
        warn: a.warn !== false,
        coach: !!a.coach,
        o: {
          sp: a.modus === 2 ? 2 : 1,
          art: 'klassisch',
          n: 5,
          level: a.level ?? 1,
          start: a.g.start,
          zeit: 0,
          hilfe: !!a.hilfe,
        },
      };
    [...hist, neu].forEach((h, i) => {
      const l = h.letzt;
      if (l)
        h.letzt = { ...l, t: Math.abs(l.from >= 0 && i ? hist[i - 1].g.b[l.from] : h.g.b[l.to]) };
    });
    return neu;
  } catch {
    return null; // unlesbarer Stand: neu anfangen
  }
}
