import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { DU, L } from '../../i18n/sprache.js';
import { state } from '../../state/zustand.js';
import { zeigeAktionen } from '../../ui/aktionsleiste.js';
import { blickText, farbe } from '../../ui/beschriftung.js';
import { maleBrett } from '../../ui/brett.js';
import { figurSvg } from '../../ui/figuren.js';
import { knoepfe, konfetti } from '../../ui/overlay.js';
import { zeigeMeldung, zeigeSeite } from '../../ui/seiten.js';
import { geheZu } from '../../router.js';
import { hilfenAn, serie } from './raetsel.js';

export function zeichneRaetsel() {
  const r = state.raetsel,
    g = r.g,
    frei = r.zustand === 'spiel' && !g.turn,
    zs = frei ? engine.zuege(g) : [];
  if (state.blick !== null && (g.b[state.blick] >= 0 || !hilfenAn())) state.blick = null;
  maleBrett(g, {
    letzt: r.letzt,
    rat: r.rat,
    wahl: state.auswahl,
    blick: state.blick,
    ziel: new Set(
      (state.blick !== null || !hilfenAn() ? [] : zs)
        .filter((m) => m.from === state.auswahl)
        .map((m) => m.to),
    ),
  });
  for (const q of [0, 1])
    zeigeSeite(q, g, {
      dran: r.zustand === 'spiel' ? g.turn : -1,
      weg: r.weg,
      name: [DU, farbe(1)],
    });
  const ziel = r.n + L(' Zügen', ' moves');
  if (state.blick !== null) zeigeMeldung(...blickText(g));
  else if (r.zustand === 'geloest')
    zeigeMeldung(
      L('Gelöst!', 'Solved!'),
      r.hilfe
        ? L('Mit Hinweis geschafft', 'Solved with a hint')
        : r.versuch === 1
          ? L('Im ersten Versuch, stark!', 'First try, impressive!')
          : L(r.versuch + '. Versuch', 'Attempt ' + r.versuch),
    );
  else if (r.zustand === 'falsch')
    zeigeMeldung(
      r.n ? L('Das war es noch nicht', 'Not quite') : L('Nicht geschafft', 'Not this time'),
      r.warum,
    );
  else
    zeigeMeldung(
      g.turn ? L('Dunkel antwortet …', 'Dark is replying …') : L('Du bist am Zug', 'Your move'),
      r.n
        ? L(
            `Noch ${r.rest} ${r.rest === 1 ? 'Zug' : 'Züge'}`,
            `${r.rest} ${r.rest === 1 ? 'move' : 'moves'} left`,
          )
        : L(
            `Dunkel hat noch ${engine.zahl(g, 1)} Figuren`,
            `Dark still has ${engine.zahl(g, 1)} pieces`,
          ),
    );
  const s = serie();
  $('tafel').innerHTML =
    `<p class="mittig">${r.n ? L(`<b>Gewinne in ${ziel}.</b> Danach darf Dunkel nur noch eine Figur haben.`, `<b>Win in ${ziel}.</b> Dark may have only one piece left by then.`) : L('<b>Gewinne die ganze Partie.</b> Dunkel spielt wie der Bot auf Mittel.', '<b>Win the whole game.</b> Dark plays like the medium bot.')}<br><span class="leise">${hilfenAn() ? L('Tippe dunkle Figuren an, um ihre Felder zu sehen.', 'Tap dark pieces to see their squares.') : L('Zughilfen sind aus.', 'Move hints are off.')}</span></p>`;
  zeigeAktionen([
    r.zustand !== 'geloest' && [
      'rzur',
      L('Zug zurück', 'Undo move'),
      !r.hist.length,
      r.zustand === 'falsch',
    ],
    ['rneu', L('Von vorn', 'Restart'), r.zustand === 'spiel' && !r.letzt],
    r.zustand === 'spiel' && [
      'rhilf',
      r.sucht
        ? L('Moment …', 'One moment …')
        : r.rat?.to === -1
          ? L('Zug zeigen', 'Show move')
          : L('Hinweis', 'Hint'),
      !frei || !!r.sucht,
    ],
    ['rauge', hilfenAn() ? L('Hilfen aus', 'Markers off') : L('Hilfen an', 'Markers on'), false],
  ]);
  if (r.zustand === 'geloest' && !r.gefeiert) {
    r.gefeiert = true;
    $('ausbild').innerHTML = figurSvg(5, 0);
    $('austitel').textContent = L('Gelöst!', 'Solved!');
    $('austext').textContent =
      (r.n ? L('Gewonnen in ', 'Won in ') + ziel + '.' : L('Partie gewonnen.', 'Game won.')) +
      (s > 1 ? L(` ${s} Tage in Folge!`, ` ${s} days in a row!`) : '');
    konfetti();
    knoepfe([
      [L('Fertig', 'Done'), () => geheZu('raetsel'), 1],
      [
        L('Brett ansehen', 'View board'),
        () => {
          r.zu = true;
          $('aus').hidden = true;
        },
      ],
    ]);
    $('aus').className = 'sieg';
  }
  $('aus').hidden = r.zustand !== 'geloest' || !!r.zu;
}
