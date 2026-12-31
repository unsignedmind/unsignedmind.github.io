import { FIGUREN } from '../data/figuren.js';

let satz = 'original'; // eingestellter Figurensatz

// Figur der Art t für Seite p. Mit eigenem Satz bleibt sie so, sonst wechselt sie mit dem eingestellten.
export const figurSvg = (t, p, fest) =>
  `<svg class="fig s${p}"${fest ? '' : ` data-t="${t}"`} viewBox="0 0 48 48" aria-hidden="true">${FIGUREN[fest || satz][t - 1]}</svg>`;

// Tauscht auch alle Figuren, die schon auf der Seite stehen
export function waehleFiguren(neu) {
  if (neu === satz) return;
  satz = neu;
  for (const f of document.querySelectorAll('.fig[data-t]'))
    f.innerHTML = FIGUREN[satz][f.dataset.t - 1];
}

// Kleine Brettbilder: Figuren als {Feld: Art}, dunkel negativ; k sind Klassen je Feld, fest ein eigener Figurensatz
export const miniBrett = (n, b, k = {}, fest) =>
  `<div class="mini" style="--n:${n}" aria-hidden="true">${Array.from({ length: n * n }, (_, i) => `<i class="${k[i] || ''}${(((i / n) | 0) + (i % n)) % 2 ? '' : ' d'}">${b[i] ? figurSvg(Math.abs(b[i]), b[i] < 0 ? 1 : 0, fest) : k[i] === 'q' ? '?' : ''}</i>`).join('')}</div>`;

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
