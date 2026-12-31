import { $ } from '../lib/dom.js';
import * as engine from '../engine/index.js';
import { L, NAME } from '../i18n/sprache.js';
import { state } from '../state/zustand.js';
import { wer } from './beschriftung.js';
import { figurSvg } from './figuren.js';

// Leiste einer Seite: Name, Figurenzahl, Figuren auf der Hand oder geschlagene
export function zeigeSeite(q, g, o = {}) {
  const n = engine.zahl(g, q),
    box = $('s' + q);
  let h = '';
  if (engine.rest(g.hand[q])) {
    for (const t of [5, 4, 3, 2, 1])
      if (g.hand[q][t]) {
        const an = o.an === q,
          m = g.hand[q][t],
          bild = figurSvg(t, q) + (m > 1 ? `<em>${m}</em>` : '');
        h += an
          ? `<button type="button" data-t="${t}" aria-label="${L(NAME[t] + ' setzen, noch ' + m, 'Place ' + NAME[t] + ', ' + m + ' left')}" aria-pressed="${t === state.hand}">${bild}</button>`
          : `<span>${bild}</span>`;
      }
  } else for (const t of o.weg?.[q] || []) h += `<span class="weg">${figurSvg(t, q)}</span>`;
  const viele = (o.weg?.[q] || []).length > 7;
  box.className = 'seite' + (o.dran === q ? ' dran' : '');
  box.innerHTML = `${o.bild || ''}<b>${o.name ? o.name[q] : wer(q)}<small>${engine.rest(g.hand[q]) ? L('stellt auf', 'setting up') : o.versteckt === q ? L('steht bereit', 'ready') : n + (n === 1 ? L(' Figur', ' piece') : L(' Figuren', ' pieces'))}</small></b><div class="hand${viele ? ' eng' : ''}">${h}</div>`;
}

// Statuszeile unter dem Brett
export const zeigeMeldung = (t, u) => {
  $('status').innerHTML = `<span>${t}</span>${u ? `<small>${u}</small>` : ''}`;
};
