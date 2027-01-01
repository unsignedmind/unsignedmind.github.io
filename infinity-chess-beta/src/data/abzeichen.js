// Motive der Abzeichen auf 64 × 64. Die Farben kommen aus styles/erfolge.css, offene sind dort nur ein Umriss:
// Klassen mit m- davor: h helle Fläche, d dunkle, r g t farbige Flächen, l Linie, p dicker Pfeil mit Kontur
import { FIGUREN } from './figuren.js';

// Figur der Art t an der Stelle x, y in Größe s
const fig = (t, x, y, s, klasse = 'h') =>
  `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 48 48" overflow="visible" class="m-${klasse}">${FIGUREN.original[t - 1]}</svg>`;
// Dieselbe Figur auf jedem Nachbarbrett: Was rechts hinausgeht, kommt links herein
const rundum = (t, x, y, s, versatz) =>
  versatz.map(([a, b]) => fig(t, x - 64 * a, y - 64 * b, s)).join('');
const pfeil = (d) => `<path class="m-p" d="${d}"/><path class="m-p innen" d="${d}"/>`;
const flaeche = (klasse, d) => `<path class="m-${klasse}" d="${d}"/>`;

const SCHLEIFE =
  'M32 32c-5-8-9-11-14-11a11 11 0 0 0 0 22c5 0 9-3 14-11s9-11 14-11a11 11 0 0 1 0 22c-5 0-9-3-14-11z';
const BOGEN = 'M12 40a22 22 0 1 0 5-24';

export const MOTIVE = {
  grenzgaenger:
    rundum(4, 27, 4, 56, [
      [0, 0],
      [1, 0],
    ]) + pfeil('M11 32h21M24 23l9 9-9 9'),
  ecke:
    rundum(3, 28, 25, 54, [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) + pfeil('M14 18l17 17M31 22v13H18'),
  hintertuer:
    rundum(2, 13, 27, 56, [
      [0, 0],
      [0, 1],
    ]) + pfeil('M14 20v24M5 36l9 9 9-9'),
  portal:
    '<circle class="m-r" cx="32" cy="32" r="25"/><circle class="m-h" cx="32" cy="32" r="18.5"/>' +
    fig(4, 15, 14, 34),
  grenzenlos: `<g class="breit">${pfeil(SCHLEIFE)}</g>`,
  blitzsieg: flaeche('g', 'M37 7L15 36h14l-4 21 24-31H34z'),
  bauernarmee: fig(1, -1, 8, 38) + fig(1, 27, 8, 38) + fig(1, 10, 17, 44),
  reserve: fig(4, 2, 12, 38) + fig(1, 27, 17, 36),
  bauernaufstand:
    flaeche('l', 'M47 58V12') + flaeche('r', 'M47 9H21l6 8-6 8h26z') + fig(1, 3, 20, 42),
  comeback: pfeil(BOGEN) + flaeche('g', 'M26 5L10 15l15 11z') + fig(1, 16, 17, 32),
  kroenung: fig(5, 1, 6, 38, 'g') + fig(5, 22, 19, 42),
  unberuehrt:
    flaeche('t', 'M32 6l22 7v16c0 15-10 24-22 29C20 53 10 44 10 29V13z') + fig(5, 15, 13, 34),
  weltreise:
    '<circle class="m-t" cx="32" cy="32" r="24"/>' +
    flaeche('l', 'M8 32h48M32 8c-15 14-15 34 0 48M32 8c15 14 15 34 0 48M12 20h40M12 44h40'),
  riesentoeter: fig(4, 15, -1, 56, 'd') + fig(1, -1, 30, 32),
  gipfel:
    flaeche('t', 'M4 56l25-37 9 13 5-7 17 31z') +
    flaeche('h', 'M29 19l-9 13.5 6-2 4 4 4-5 2-1z') +
    flaeche('r', 'M29 19V5l14 5-14 5'),
  dranbleiber:
    flaeche(
      'r',
      'M33 5c3 11 18 16 18 33 0 12-8 20-19 20s-19-8-19-20c0-8 5-12 7-18 4 2 5 5 6 8 5-5 8-13 7-23z',
    ) + flaeche('g ohne', 'M33 31c1 6 8 8 8 16 0 5-4 8-9 8s-9-3-9-8c0-6 7-8 10-16z'),
  blick:
    flaeche('h', 'M4 32q28-36 56 0-28 36-56 0z') +
    '<circle class="m-t" cx="32" cy="32" r="11"/><circle class="m-d ohne" cx="32" cy="32" r="5"/>',
};
