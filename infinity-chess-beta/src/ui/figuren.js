const auge = (...p) =>
  p.map(([x, y]) => `<circle class="au" cx="${x}" cy="${y}" r="2.1"/>`).join('');

const FUSS = '<path d="M10 43h28v-3q0-4-4-4H14q-4 0-4 4z"/>';

const FORM = [
  '',
  '<path d="M16 36q6-6 4-12h8q-2 6 4 12z"/><circle cx="24" cy="17" r="9"/>' +
    auge([21, 17], [27, 17]),
  '<path d="M14 36q0-9 8-14l-7 3q-4 1-5-3l8-11 1-6 5 4q13 2 13 18 0 5-3 9z"/><path d="M27 14q5 4 5 13" fill="none"/>' +
    auge([20, 15.5]),
  '<path d="M16 36q4-4 3-7-6-4-6-10 0-8 11-15 11 7 11 15 0 6-6 10-1 3 3 7z"/><path d="M29 9l-5 7" fill="none"/>' +
    auge([20, 22], [27, 22]),
  '<path d="M14 36l2-17h-3V8h5v4h4V8h4v4h4V8h5v11h-3l2 17z"/><path d="M16 19h16" fill="none"/>' +
    auge([21, 25], [27, 25]),
  '<path d="M13 36L9 14l8 8 7-12 7 12 8-8-4 22z"/><circle cx="9" cy="12" r="3"/><circle cx="24" cy="8" r="3"/><circle cx="39" cy="12" r="3"/>' +
    auge([21, 29], [27, 29]),
];

// Figur der Art t für Seite p
export const figurSvg = (t, p) =>
  `<svg class="fig s${p}" viewBox="0 0 48 48" aria-hidden="true">${FORM[t]}${FUSS}</svg>`;

// Kleine Brettbilder: Figuren als {Feld: Art}, dunkel negativ; k sind Klassen je Feld
export const miniBrett = (n, b, k = {}) =>
  `<div class="mini" style="--n:${n}" aria-hidden="true">${Array.from({ length: n * n }, (_, i) => `<i class="${k[i] || ''}${(((i / n) | 0) + (i % n)) % 2 ? '' : ' d'}">${b[i] ? figurSvg(Math.abs(b[i]), b[i] < 0 ? 1 : 0) : k[i] === 'q' ? '?' : ''}</i>`).join('')}</div>`;

export const modusBild = (m) =>
  m === 'klassisch'
    ? miniBrett(3, { 1: -4, 3: -1, 5: 2, 7: 3 })
    : m === 'zufall'
      ? miniBrett(3, { 0: -2, 2: 4, 4: 1, 5: -1, 6: 3 })
      : m === 'armee'
        ? miniBrett(3, { 0: 1, 1: 1, 2: 1, 4: 5, 6: 2, 7: 4, 8: 3 })
        : m === 'blind'
          ? miniBrett(3, { 6: 4, 7: 1, 8: 3 }, { 0: 'q', 1: 'q', 2: 'q' })
          : miniBrett(3, { 3: 4, 8: -2 }, { 0: 'po', 4: 'lo', 7: 'po' });
