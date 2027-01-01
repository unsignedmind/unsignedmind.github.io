// Klänge des Spiels, alle aus Web Audio und ohne Dateien. Grundlage ist ein trockenes Holzbrett.
import { rausch, ton } from './synth.js';

// Holz auf Holz: ein kurzes Klacken und zwei schnell gedämpfte Eigentöne
function tock(k, nach, { g = 1, f = 1 } = {}) {
  rausch(k, nach, { f: 2100 * f, q: 1.2, d: 0.018, g: 0.5 * g, an: 0.001 });
  ton(k, nach, { f: [500 * f, 455 * f], d: 0.11, g: 0.5 * g, an: 0.001 });
  ton(k, nach, { f: 1230 * f, d: 0.045, g: 0.2 * g, an: 0.001 });
}

// Warmer Ton für Melodien, etwa wie ein Xylophon
function stab(k, nach, f, d, g = 0.3) {
  ton(k, nach, { f, d, g });
  ton(k, nach, { f: f * 2, d: d * 0.6, g: g * 0.25 });
  ton(k, nach, { f: f * 4, d: d * 0.2, g: g * 0.18 });
}

const C5 = 523.25,
  E5 = 659.25,
  G5 = 783.99,
  A4 = 440,
  C6 = 1046.5,
  E6 = 1318.5,
  G6 = 1568;

// Jeder Eintrag: [Dauer in s, Funktion(k, zusatz)]
export const KLAENGE = {
  setzen: [0.1, (k) => tock(k, 0, { g: 0.9 })],
  // landet: wann die Figur in der Animation ankommt
  ziehen: [
    0.3,
    (k, { landet = 0.2 }) => {
      rausch(k, 0, { f: [700, 1100], q: 0.9, d: landet, g: 0.11, an: landet * 0.4 });
      tock(k, landet);
    },
  ],
  schlagen: [
    0.35,
    (k, { landet = 0.2 }) => {
      rausch(k, 0, { f: [700, 1300], q: 0.9, d: landet, g: 0.11, an: landet * 0.4 });
      tock(k, landet, { g: 1.15, f: 0.78 });
      tock(k, landet + 0.06, { g: 0.95, f: 0.66 });
      ton(k, landet, { f: [260, 170], d: 0.13, g: 0.45, typ: 'triangle', an: 0.001 });
    },
  ],
  // seite: Verlauf im Stereobild, am einen Rand hinaus und am anderen herein
  rand: [
    0.3,
    (k, { seite = [0, 0] }) => {
      rausch(k, 0, { f: [900, 3400], q: 1.6, d: 0.15, g: 0.65, an: 0.09, seite: [0, seite[0]] });
      rausch(k, 0.12, {
        f: [3400, 1000],
        q: 1.6,
        d: 0.17,
        g: 0.65,
        an: 0.04,
        seite: [seite[1], 0],
      });
    },
  ],
  dame: [
    0.5,
    (k) => [C6, E6, G6].forEach((f, i) => stab(k, i * 0.085, f, i === 2 ? 0.33 : 0.2, 0.24)),
  ],
  sieg: [
    1.2,
    (k) => {
      [C5, E5, G5].forEach((f, i) => stab(k, i * 0.11, f, 0.3, 0.2));
      for (const f of [C5, E5, G5, C6]) stab(k, 0.36, f, 0.84, 0.11);
    },
  ],
  geloest: [
    0.6,
    (k) => {
      stab(k, 0, G5, 0.2);
      stab(k, 0.1, C6, 0.5);
      stab(k, 0.1, E6, 0.5, 0.16);
    },
  ],
  niederlage: [
    0.8,
    (k) => {
      stab(k, 0, C5, 0.4, 0.34);
      stab(k, 0.26, A4, 0.54, 0.36);
    },
  ],
  remis: [0.6, (k) => [0, 0.2].forEach((t) => stab(k, t, G5, 0.38, 0.28))],
  tick: [0.03, (k) => ton(k, 0, { f: 1900, d: 0.03, g: 0.28, an: 0.001 })],
  richtig: [
    0.35,
    (k) => {
      tock(k, 0, { g: 0.9 });
      stab(k, 0.05, E6, 0.3, 0.22);
    },
  ],
  falsch: [0.16, (k) => ton(k, 0, { f: [460, 250], d: 0.16, g: 0.32, an: 0.006, ab: 0.03 })],
};
