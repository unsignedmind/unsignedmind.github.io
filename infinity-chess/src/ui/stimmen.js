// Laute der Bots aus data/bots.js, je Name [Dauer in s, Funktion(k), Pegel].
// Der Pegel gleicht aus, dass manche Laute von Natur aus lauter wirken, gemessen ohne die Tiefen, die ein Handy nicht abgibt.
// Verspielte, reine Töne statt nachgeahmter Tiere. Kurz, damit sie auch bei vielen Zügen nicht stören.
import { ton } from './synth.js';

export const STIMMEN = {
  // Küken: zweimal hohes Fiepsen
  Piep: [
    0.2,
    (k) => {
      ton(k, 0, { f: [2500, 3500, 2900], d: 0.08, g: 0.3, an: 0.012, ab: 0.03 });
      ton(k, 0.11, { f: [2700, 3900, 3100], d: 0.09, g: 0.34, an: 0.012, ab: 0.03 });
    },
    0.6,
  ],
  // Frosch: zwei schnelle Perlenketten, „ri-bit“
  Quentin: [
    0.28,
    (k) => {
      for (const [t, n, von] of [
        [0, 6, 420],
        [0.13, 9, 520],
      ])
        for (let i = 0; i < n; i++)
          ton(k, t + i * 0.014, { f: von + i * 55, d: 0.022, g: 0.4, typ: 'triangle', an: 0.003 });
    },
    1.24,
  ],
  // Hase: zwei federnde Hüpfer, der zweite höher
  Hoppel: [
    0.28,
    (k) => {
      ton(k, 0, { f: [420, 860], d: 0.1, g: 0.4, an: 0.006, ab: 0.02 });
      ton(k, 0.13, { f: [560, 1180], d: 0.13, g: 0.4, an: 0.006, ab: 0.03 });
    },
    0.65,
  ],
  // Katze: ein gesungenes „Miu“
  Minka: [
    0.3,
    (k) => {
      const f = [760, 1180, 1120, 820];
      ton(k, 0, { f, d: 0.3, g: 0.4, an: 0.03, ab: 0.12 });
      ton(k, 0, { f: f.map((x) => x * 2), d: 0.24, g: 0.08, an: 0.04, ab: 0.06 });
    },
    0.39,
  ],
  // Fuchs: zwei kecke Jauchzer
  Ferdi: [
    0.26,
    (k) => {
      ton(k, 0, { f: [880, 1500, 1050], d: 0.09, g: 0.36, typ: 'triangle', an: 0.006, ab: 0.03 });
      ton(k, 0.12, { f: [980, 1750, 1000], d: 0.13, g: 0.4, typ: 'triangle', an: 0.006, ab: 0.05 });
    },
    0.62,
  ],
  // Eule: „Hu-huu“ wie auf einer Flöte
  Olga: [
    0.3,
    (k) => {
      for (const [t, d, f] of [
        [0, 0.1, 659],
        [0.125, 0.175, 554],
      ]) {
        ton(k, t, { f: [f * 0.96, f, f], d, g: 0.45, an: 0.02, ab: d * 0.45 });
        ton(k, t, { f: f * 3, d: d * 0.7, g: 0.03, an: 0.02 });
      }
    },
    0.4,
  ],
  // Wolf: kurzes, rundes Heulen
  Grimm: [
    0.3,
    (k) => {
      const f = [330, 560, 590, 520];
      ton(k, 0, { f, d: 0.3, g: 0.4, typ: 'triangle', an: 0.04, ab: 0.14 });
      ton(k, 0, { f: f.map((x) => x * 1.012), d: 0.3, g: 0.25, an: 0.05, ab: 0.12 });
    },
    0.4,
  ],
  // Krake: aufsteigende Blasen
  Okto: [
    0.3,
    (k) =>
      [
        [0, 330],
        [0.07, 480],
        [0.125, 390],
        [0.21, 620],
      ].forEach(([t, f]) => ton(k, t, { f: [f, f * 2.1], d: 0.075, g: 0.45, an: 0.012, ab: 0.02 })),
    0.52,
  ],
  // Drache: drei Glastöne, die aufblitzen
  Smilla: [
    0.3,
    (k) =>
      [1568, 2093, 2794].forEach((f, i) => {
        ton(k, i * 0.05, { f, d: 0.2, g: 0.28, an: 0.002 });
        ton(k, i * 0.05, { f: f * 2.01, d: 0.1, g: 0.07, an: 0.002 });
      }),
    0.9,
  ],
  // Sternbild: schwebende Quinten, leicht verstimmt
  Infinity: [
    0.3,
    (k) =>
      [587.3, 591, 880, 885.5, 1318.5, 1760].forEach((f, i) =>
        ton(k, i * 0.012, { f, d: 0.3 - i * 0.012, g: 0.17 - i * 0.018, an: 0.07, ab: 0.08 }),
      ),
    0.56,
  ],
};
