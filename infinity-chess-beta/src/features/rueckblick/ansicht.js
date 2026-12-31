// Zeichnet den Rückblick: Brett, Verlaufskurve, Bewertung des Zugs und die stärksten Alternativen
import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { AKK, DU, L, NAME } from '../../i18n/sprache.js';
import { koordAn, state } from '../../state/zustand.js';
import { zeigeAktionen } from '../../ui/aktionsleiste.js';
import { vorzeitigText, wer } from '../../ui/beschriftung.js';
import { maleBrett } from '../../ui/brett.js';
import { feldname, wegname } from '../../ui/feldnamen.js';
import { figurSvg } from '../../ui/figuren.js';
import { begruende } from '../coach/text.js';
import { chance } from './chance.js';

// „ e2 nach e4“, wenn Koordinaten eingeschaltet sind
const felderText = (g, m) =>
  koordAn() ? ` ${feldname(g.f.n, m.from)}${L(' nach ', ' to ')}${feldname(g.f.n, m.to)}` : '';

// Urteil über den gespielten Zug als [Text, Klasse]
const zugnote = (a) =>
  a.liste.length < 2
    ? [L('Einziger Zug', 'Only move'), '']
    : a.gleich
      ? [L('Bester Zug', 'Best move'), '']
      : a.minus < 0.04
        ? [L('Guter Zug', 'Good move'), '']
        : a.minus < 0.12
          ? [L('Ungenau', 'Inaccurate'), 'f1']
          : a.minus < 0.3
            ? [L('Fehler', 'Mistake'), 'f2']
            : [L('Grober Fehler', 'Blunder'), 'f2'];

function schlussText(rb) {
  return rb.start
    ? L(
        'Die Partie war schon mit dem Aufstellen fast entschieden. Achte beim nächsten Mal darauf, welche Figuren am Anfang angegriffen werden können.',
        'The game was almost decided by the setup. Next time, watch which pieces can be attacked right at the start.',
      )
    : rb.wende < 0
      ? L(
          'Es gab keinen einzelnen großen Fehler, die Partie hat sich langsam entschieden.',
          'There was no single big mistake, the game was decided gradually.',
        )
      : L('Schlussstellung.', 'Final position.');
}

// p: Stellung samt gespieltem Zug, a: ihre Analyse
function zugText(rb, p, a) {
  const w = wer(p.g.turn);
  const m = p.m;
  let txt = m
    ? `${w === DU ? L('Du ziehst', 'You move') : w === 'Bot' ? L('Der Bot zieht', 'The bot moves') : w + L(' zieht', ' moves')} ${AKK[m.t]}${felderText(p.g, m)}${wegname(p.g, m)} (${L('gelb', 'yellow')}).`
    : L('Kein Zug möglich, ausgesetzt.', 'No move possible, passed.');
  if (a.liste.length > 1 && a.minus >= 0.04)
    txt +=
      a.liste.filter((x) => chance(a.w) - chance(x.w) < 0.04).length > 1
        ? L(' Es gab mehrere bessere Züge.', ' There were several better moves.')
        : L(' Es gab einen besseren Zug.', ' There was a better move.');
  if (rb.i === 0 && rb.start)
    txt += L(
      ' Schon nach dem Aufstellen war die Partie fast entschieden.',
      ' The game was almost decided right after the setup.',
    );
  return txt;
}

const schlussKopf = (rb) =>
  `<h2>${rb.sieger < 0 ? L('Remis', 'Draw') : wer(rb.sieger) === DU ? L('Du hast gewonnen', 'You won') : wer(rb.sieger) === 'Bot' ? L('Der Bot hat gewonnen', 'The bot won') : wer(rb.sieger) + L(' hat gewonnen', ' won')}</h2>`;

function zugKopf(rb, p, a) {
  const { i, pos, wende } = rb;
  const m = p.m;
  const t = p.g.turn;
  const w = wer(t);
  const note = zugnote(a);
  return `<div class="werzug s${t}">${figurSvg(m ? m.t : 1, t)}<span><b>${w === DU ? L('Dein Zug', 'Your move') : w === 'Bot' ? L('Zug des Bots', "Bot's move") : L('Zug von ' + w, w + "'s move")}</b><small>${i + 1} ${L('von', 'of')} ${pos.length - 1}${i === wende ? L(', hier kippt die Partie', ', turning point') : ''}</small></span><span class="note ${note[1]}">${note[0]}</span></div>`;
}

function verlaufHtml({ hell, pos, i, wende }) {
  const fuerWen = wer(0) === DU ? L('dich', 'you') : L('Hell', 'Light');
  return `<div id="kurve" role="group" aria-label="${L('Verlauf, je höher das Rosa, desto besser für ', 'Course of the game, the higher the pink, the better for ')}${fuerWen}">${hell.map((x, k) => `<button type="button" data-i="${k}" class="${k === i ? 'jetzt' : ''}${k === wende ? ' wende' : ''}${k === pos.length - 1 ? ' schluss' : pos[k].g.turn ? ' d' : ''}" aria-label="${k < pos.length - 1 ? L('Zug ', 'Move ') + (k + 1) + ', ' + wer(pos[k].g.turn) : L('Ende', 'End')}, ${Math.round(x * 100)} ${L('Prozent', 'percent')}"><span style="height:${Math.max(14, x * 100)}%"></span></button>`).join('')}</div>
<p class="leise">${L('Rosa: Chancen für ', 'Pink: chances for ')}${fuerWen}${L('. Streifen: wer zieht.', '. Stripe: whose move.')}</p>`;
}

function alternativenHtml(p, a, zeig) {
  const m = p.m;
  return `<div class="zuege"><h3>${L('Stärkste Züge', 'Strongest moves')}</h3>${a.liste
    .map((x, k) => {
      const d = chance(a.w) - chance(x.w),
        g = x.from === m.from && x.to === m.to,
        [l, c] = !k
          ? [L('am stärksten', 'strongest'), '']
          : d < 0.04
            ? [L('gleich gut', 'just as good'), '']
            : d < 0.12
              ? [L('etwas schwächer', 'slightly weaker'), 'w1']
              : [L('deutlich schwächer', 'much weaker'), 'w2'];
      return `<button type="button" data-alt="${k}" aria-pressed="${k === zeig}"><b>${k + 1}. ${NAME[x.t]}${felderText(p.g, x)}${wegname(p.g, x)}${g ? L(' (gespielt)', ' (played)') : ''}</b><i class="${c}">${l}</i><small>${begruende(p.g, x, true)}</small></button>`;
    })
    .join(
      '',
    )}<p class="leise">${L('Antippen spielt den Zug türkis auf dem Brett. Nochmal antippen zeigt wieder den echten Zug.', 'Tap a move to play it in turquoise on the board. Tap again to go back to the actual move.')}</p></div>`;
}

export function zeichneRueck() {
  const rb = state.rueckblick;
  const { pos, ana, i, wende, fertig } = rb;
  const p = pos[i];
  const a = fertig ? ana[i] : null;
  const letzter = i === pos.length - 1;

  // Gezeigt wird die Stellung nach dem Zug: dem gespielten (gelb) oder einer angetippten Alternative (türkis)
  const zeig = a && rb.alt != null ? rb.alt : -1;
  const zug = zeig >= 0 ? a.liste[zeig] : p.m;
  let g = p.g;
  if (zug && !rb.vorher && !letzter) {
    g = engine.kopie(p.g);
    engine.mach(g, zug);
  }
  const marke = zug && (rb.vorher ? { from: zug.from, to: -1 } : zug);
  maleBrett(g, letzter ? { letzt: rb.q.letzt } : zeig >= 0 ? { rat: marke } : { letzt: marke });

  if (!fertig) {
    zeigeAktionen([]);
    $('tafel').innerHTML =
      `<h2>${L('Einen Moment', 'One moment')}</h2><p>${L('Der Coach sieht sich die Partie an: Zug ', 'The coach is looking at the game: move ')}${ana.length} ${L('von', 'of')} ${pos.length - 1}</p>`;
    return;
  }
  zeigeAktionen([
    ['rbz', L('Zurück', 'Back'), !i],
    ['rbv', L('Weiter', 'Next'), letzter],
    wende >= 0 && ['rbw', L('Wendepunkt', 'Turning point'), i === wende],
    ['abhier', L('Zug neu spielen', 'Replay this move'), letzter],
  ]);
  $('tafel').innerHTML = [
    letzter ? schlussKopf(rb) : zugKopf(rb, p, a),
    verlaufHtml(rb),
    `<p>${letzter ? (rb.q.g.auf === undefined ? '' : vorzeitigText(rb.q.g.auf) + ' ') + schlussText(rb) : zugText(rb, p, a)}</p>`,
    a && p.m && a.liste.length > 1 ? alternativenHtml(p, a, zeig) : '',
  ].join('\n');
}
