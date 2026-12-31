// Einkauf im Armee-Modus
import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { botStaerke } from '../../data/botelo.js';
import { L, NAME } from '../../i18n/sprache.js';
import { state } from '../../state/zustand.js';
import { farbe } from '../../ui/beschriftung.js';
import { figurSvg } from '../../ui/figuren.js';
import { geheZu, registriereRoute } from '../../router.js';
import { neuesSpiel } from '../partie/neu.js';
import { nachRueckfrage } from '../partie/rueckfrage.js';

// Einkauf für Seite q. fertig: Armeen, die schon stehen
export function beginneEinkauf(o, q, fertig) {
  const geld = engine.BUDGET[o.n] + (q !== o.start ? engine.KOMP.armee[o.n] : 0),
    alt = state.partie.armeen?.[o.n + '-' + q];
  let h = alt ? alt.slice() : engine.SATZ[o.n].slice();
  if (preis(h) > geld) h = engine.SATZ[o.n].slice();
  state.einkauf = { o, q, fertig, h, geld };
  zeigeKauf();
  geheZu('armee');
  scrollTo(0, 0);
}

const preis = (h) => h.reduce((s, x, i) => s + x * engine.PREIS[i], 0);

function zeigeKauf() {
  const { o, q, h, geld } = state.einkauf,
    frei = geld - preis(h),
    k = engine.rest(h),
    max = engine.MAXFIG[o.n];
  $('at').textContent =
    o.sp === 1 ? L('Deine Armee', 'Your army') : L('Armee für ', 'Army for ') + farbe(q);
  $('punkte').innerHTML =
    `${L(`Noch ${frei} von ${geld} Punkten`, `${frei} of ${geld} points left`)}<small>${k < 3 ? L('Mindestens 3 Figuren', 'At least 3 pieces') : k >= max ? L(`Höchstens ${max} Figuren erreicht`, `Limit of ${max} pieces reached`) : k + L(' Figuren, höchstens ', ' pieces, at most ') + max}</small>`;
  $('kauf').innerHTML = [5, 4, 3, 2, 1]
    .map(
      (t) =>
        `<div>${figurSvg(t, q)}<span>${NAME[t]}<small>${engine.PREIS[t]} ${L('Punkte', 'points')}</small></span><button type="button" data-t="${t}" data-d="-1" aria-label="${L(NAME[t] + ' weniger', 'Fewer: ' + NAME[t])}" ${h[t] ? '' : 'disabled'}>−</button><output>${h[t]}</output><button type="button" data-t="${t}" data-d="1" aria-label="${L(NAME[t] + ' mehr', 'More: ' + NAME[t])}" ${frei >= engine.PREIS[t] && k < max ? '' : 'disabled'}>+</button></div>`,
    )
    .join('');
  $('afertig').disabled = k < 3;
  $('afertig').textContent =
    o.sp === 2 && !q ? L('Weiter: Dunkel wählt', 'Next: Dark chooses') : L('Los geht’s', 'Start');
}

export function initArmee() {
  registriereRoute('armee', { pruefe: () => (state.einkauf ? null : 'einrichten') });

  $('kauf').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { t, d } = b.dataset;
    state.einkauf.h[t] += +d;
    zeigeKauf();
    const w = $('kauf').querySelector(`[data-t="${t}"][data-d="${d}"]`);
    (w.disabled ? $('kauf').querySelector(`[data-t="${t}"]:not(:disabled)`) : w)?.focus();
  });
  $('azuf').onclick = () => {
    state.einkauf.h = engine.armee(state.einkauf.o.n, state.einkauf.geld, 2);
    zeigeKauf();
  };
  $('afertig').onclick = () => {
    const { o, q, h } = state.einkauf;
    state.partie.armeen = { ...state.partie.armeen, [o.n + '-' + q]: h.slice() };
    const fertig = [...state.einkauf.fertig, h];
    if (!q && o.sp === 2) return beginneEinkauf(o, 1, fertig);
    if (!q)
      fertig.push(
        engine.armee(
          o.n,
          engine.BUDGET[o.n] + (o.start === 0 ? engine.KOMP.armee[o.n] : 0),
          botStaerke(o),
        ),
      );
    nachRueckfrage(() => neuesSpiel(o, fertig));
  };
}
