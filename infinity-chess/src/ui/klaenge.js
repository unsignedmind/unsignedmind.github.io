// Klänge des Spiels, alle aus Web Audio und ohne Dateien. Grundlage ist ein trockenes Holzbrett.
import { rausch, ton } from './synth.js';

// Holz auf Holz: ein kurzes Klacken und zwei schnell gedämpfte Eigentöne. Jeder Anschlag fällt etwas anders aus,
// wie bei einer echten Figur, die nie zweimal gleich aufkommt.
const um = (x, breite) => x * (1 - breite + Math.random() * 2 * breite);
function tock(k, nach, { g = 1, f = 1 } = {}) {
  rausch(k, nach, { f: um(2100 * f, 0.15), q: 1.2, d: 0.018, g: um(0.42 * g, 0.3), an: 0.001 });
  ton(k, nach, { f: [500 * f, 455 * f], d: um(0.1, 0.15), g: 0.5 * g, an: 0.001 });
  ton(k, nach, { f: um(1230 * f, 0.06), d: 0.045, g: um(0.18 * g, 0.5), an: 0.001 });
}

// Tonhöhe je Art: Der Bauer klingt leicht, die Dame schwer. So wiederholt sich der Klang seltener.
const GEWICHT = [1, 1.2, 1.1, 1, 0.9, 0.82];

// Warmer Ton für Melodien, etwa wie ein Xylophon
function stab(k, nach, f, d, g = 0.3) {
  ton(k, nach, { f, d, g });
  ton(k, nach, { f: f * 2, d: d * 0.6, g: g * 0.25 });
  ton(k, nach, { f: f * 4, d: d * 0.2, g: g * 0.18 });
}

const C5 = 523.25,
  E5 = 659.25,
  G5 = 783.99,
  C6 = 1046.5,
  E6 = 1318.5,
  G6 = 1568;

// Jeder Eintrag: [Dauer in s, Funktion(k, zusatz)]
export const KLAENGE = {
  setzen: [0.1, (k, { art = 0 }) => tock(k, 0, { g: 0.85, f: GEWICHT[art] })],
  // landet: wann die Figur in der Animation ankommt
  ziehen: [0.3, (k, { landet = 0.2, art = 0 }) => tock(k, landet, { g: 0.8, f: GEWICHT[art] })],
  schlagen: [
    0.35,
    (k, { landet = 0.2, art = 0 }) => {
      const f = GEWICHT[art];
      tock(k, landet, { g: 1.1, f: 0.8 * f });
      tock(k, landet + um(0.06, 0.15), { g: 0.85, f: 0.68 * f });
      ton(k, landet, { f: [260, 170], d: 0.13, g: 0.4, typ: 'triangle', an: 0.001 });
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
  // Drei weiche Schritte abwärts, die auf einem ruhigen Grundton enden
  niederlage: [
    0.8,
    (k) =>
      [
        [0, G5, 0.3],
        [0.15, E5, 0.3],
        [0.3, C5, 0.5],
      ].forEach(([t, f, d], i) => ton(k, t, { f, d, g: 0.3 - i * 0.03, an: 0.02 })),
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
