// Overlay über dem Brett: Partieende, Übergabe im Blind-Modus, gelöstes Rätsel
import { $ } from '../lib/dom.js';

// Knöpfe als [Beschriftung, Aktion, hervorgehoben]
export const knoepfe = (l) => {
  $('ausknopf').replaceChildren(
    ...l.map(([t, fn, h]) => {
      const b = document.createElement('button');
      b.className = 'knopf' + (h ? ' haupt' : '');
      b.textContent = t;
      b.onclick = fn;
      return b;
    }),
  );
};

export const konfetti = () => {
  $('konfetti').innerHTML = Array.from(
    { length: 28 },
    (_, i) =>
      `<i style="left:${Math.random() * 100}%;background:${['#ffe14d', '#7fe9e4', '#ffc2d1', '#fffaf2'][i % 4]};--w:${Math.random() * 80 - 40}px;--d:${Math.random() * 900 - 450}deg;animation-delay:${0.6 + Math.random() * 3.2}s"></i>`,
  ).join('');
};
