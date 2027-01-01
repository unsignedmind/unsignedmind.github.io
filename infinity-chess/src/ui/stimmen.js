// Laute der Bots aus data/bots.js, je Name [Dauer in s, Funktion(k), Pegel].
// Der Pegel gleicht aus, dass manche Laute von Natur aus lauter wirken, gemessen ohne die Tiefen, die ein Handy nicht abgibt.
// Kurz, damit sie auch bei vielen Zügen nicht stören.
import { kehle, rausch, ton } from './synth.js';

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
  // Frosch: schnarrend, der Mund geht auf und zu
  Quentin: [
    0.28,
    (k) => {
      const quak = { f: [165, 190, 150], rau: [62, 0.9], an: 0.015 };
      const mund = [
        [[520, 950, 560], 3.2, 5],
        [[1300, 2000, 1400], 2, 7],
      ];
      kehle(k, 0, { ...quak, mund, d: 0.11, g: 0.5, ab: 0.05 });
      kehle(k, 0.13, { ...quak, mund, d: 0.15, g: 0.6, ab: 0.08 });
    },
    0.95,
  ],
  // Hase: trommelt mit dem Hinterlauf
  Hoppel: [
    0.28,
    (k) =>
      [0, 0.055, 0.11, 0.19].forEach((t, i) => {
        ton(k, t, { f: [620, 400], d: 0.07, g: i === 3 ? 0.62 : 0.42, typ: 'triangle', an: 0.002 });
        rausch(k, t, { f: 800, q: 1, d: 0.025, g: 0.3, an: 0.001 });
      }),
    1.3,
  ],
  // Katze: „mi-a-u“ über die Resonanzen, die Tonhöhe steigt und fällt
  Minka: [
    0.3,
    (k) =>
      kehle(k, 0, {
        f: [560, 730, 760, 640, 500],
        mund: [
          [[420, 850, 1150, 850, 480], 2.6, 4],
          [[2500, 2200, 1700, 1250, 950], 1.8, 6],
          [[3400, 3300, 3100, 2900, 2700], 0.5, 8],
        ],
        d: 0.3,
        g: 0.5,
        an: 0.045,
        ab: 0.13,
      }),
    0.33,
  ],
  // Fuchs: zweimal heiser und abfallend
  Ferdi: [
    0.28,
    (k) => {
      for (const [t, g] of [
        [0, 0.5],
        [0.15, 0.6],
      ]) {
        kehle(k, t, {
          f: [430, 620, 340],
          rau: [85, 0.6],
          mund: [
            [[700, 1150, 650], 2.6, 3],
            [[1700, 2300, 1500], 1.6, 4],
          ],
          d: 0.12,
          g,
          an: 0.01,
          ab: 0.03,
        });
        rausch(k, t, { f: [1400, 2100, 1200], q: 1.5, d: 0.1, g: g * 0.55, an: 0.01 });
      }
    },
    0.8,
  ],
  // Eule: „Schu-hu“, fast reiner Ton mit etwas Atem
  Olga: [
    0.3,
    (k) => {
      for (const [t, d, f] of [
        [0, 0.1, [470, 500]],
        [0.125, 0.175, [520, 500, 440]],
      ]) {
        ton(k, t, { f, d, g: 0.5, an: 0.025, ab: d * 0.4 });
        ton(k, t, { f: f.map((x) => x * 2), d, g: 0.09, an: 0.025, ab: d * 0.3 });
        rausch(k, t, { f: 950, q: 2, d: d * 0.7, g: 0.12, an: 0.02 });
      }
    },
    0.4,
  ],
  // Wolf: tiefes Knurren. Die Resonanzen liegen hoch genug für Handylautsprecher.
  Grimm: [
    0.3,
    (k) => {
      kehle(k, 0, {
        f: [82, 98, 88],
        rau: [27, 0.85],
        mund: [
          [[430, 620, 480], 3.4, 3],
          [[1050, 1350, 1100], 2.2, 4],
          [2300, 0.8, 4],
        ],
        d: 0.3,
        g: 0.6,
        an: 0.05,
        ab: 0.14,
      });
      rausch(k, 0, { f: [500, 800, 600], q: 1, d: 0.28, g: 0.12, an: 0.06 });
    },
    0.8,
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
  // Drache: gläsern, mit Zischen
  Smilla: [
    0.3,
    (k) => {
      rausch(k, 0, { f: [4200, 6800], q: 1.4, d: 0.22, g: 0.26, an: 0.07 });
      [2093, 3322, 4730].forEach((f, i) =>
        ton(k, 0.04 + i * 0.025, { f, d: 0.24 - i * 0.04, g: 0.17 - i * 0.04 }),
      );
    },
    1.25,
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
