import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { DU, L } from '../../i18n/sprache.js';
import { darfZoom, hilfenAn, state, zoomAn } from '../../state/zustand.js';
import { ICONS, zeigeAktionen } from '../../ui/aktionsleiste.js';
import { blickText, farbe } from '../../ui/beschriftung.js';
import { zeichne } from '../../ui/ansicht.js';
import { zeigeBlase } from '../../ui/blase.js';
import { maleBrett } from '../../ui/brett.js';
import { figurSvg } from '../../ui/figuren.js';
import { knoepfe, konfetti } from '../../ui/overlay.js';
import { zeigeMeldung, zeigeSeite } from '../../ui/seiten.js';
import { geheZu } from '../../router.js';
import { tippText } from '../coach/text.js';
import { tippFertig, tippKnopf, tippMarken } from '../coach/tipp.js';
import { erfolgHinweis } from '../erfolge/text.js';
import { serie } from './raetsel.js';

// Was noch zu tun ist
const stand = (r) =>
  r.n
    ? L(
        `Noch ${r.rest} ${r.rest === 1 ? 'Zug' : 'Züge'}`,
        `${r.rest} ${r.rest === 1 ? 'move' : 'moves'} left`,
      )
    : L(
        `Dunkel hat noch ${engine.zahl(r.g, 1)} Figuren`,
        `Dark still has ${engine.zahl(r.g, 1)} pieces`,
      );

const falschTitel = (r) =>
  r.n ? L('Das war es noch nicht', 'Not quite') : L('Nicht geschafft', 'Not this time');

// Sprechblase des Coaches, null wenn er gerade nichts sagt
function coachBlase(r) {
  if (state.blick !== null || r.zustand === 'geloest') return null;
  if (r.wendeSucht)
    return {
      titel: L('Ich suche den entscheidenden Zug …', 'Looking for the decisive move …'),
      knopf: 'rwende',
    };
  const zu = () => {
    if (r.zustand === 'falsch') r.warum = null;
    else if (r.rat) r.rat.zu = true;
    r.kommentar = null;
    zeichne();
  };
  if (r.zustand === 'falsch') return r.warum && { titel: falschTitel(r), text: r.warum, zu };
  if (r.rat)
    return r.rat.zu
      ? null
      : { ...tippText(r.g, r.rat, r.rest), fuss: stand(r), knopf: 'rhilf', zu };
  return r.kommentar && { ...r.kommentar, fuss: stand(r), zu };
}

// Oben rechts, unten ist neben vier Knöpfen kein Platz mehr
function zeigeZoomknopf(sichtbar) {
  const b = $('rzoom');
  b.hidden = !sichtbar;
  b.setAttribute('aria-label', zoomAn() ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out'));
  b.querySelector('path').setAttribute('d', zoomAn() ? ICONS.zoomrein : ICONS.zoom);
}

export function zeichneRaetsel() {
  const r = state.raetsel,
    g = r.g,
    frei = r.zustand === 'spiel' && !g.turn,
    zs = frei ? engine.zuege(g) : [];
  if (state.blick !== null && (g.b[state.blick] >= 0 || !hilfenAn())) state.blick = null;
  const zoom = darfZoom() && r.zustand !== 'geloest';
  zeigeZoomknopf(zoom);
  maleBrett(g, {
    weit: zoom && (zoomAn() || state.kneift),
    letzt: r.letzt,
    ...tippMarken(r.rat),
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
    zeigeMeldung(falschTitel(r), L('Versuch es noch einmal', 'Give it another try'));
  else
    zeigeMeldung(
      g.turn ? L('Dunkel antwortet …', 'Dark is replying …') : L('Du bist am Zug', 'Your move'),
      stand(r),
    );
  const s = serie();
  $('tafel').innerHTML =
    `<p class="mittig">${r.n ? L(`<b>Gewinne in ${ziel}.</b> Danach darf Dunkel nur noch eine Figur haben.`, `<b>Win in ${ziel}.</b> Dark may have only one piece left by then.`) : L('<b>Gewinne die ganze Partie.</b> Dunkel spielt wie der Bot auf Mittel.', '<b>Win the whole game.</b> Dark plays like the medium bot.')}<br><span class="leise">${hilfenAn() ? L('Tippe dunkle Figuren an, um ihre Felder zu sehen.', 'Tap dark pieces to see their squares.') : L('Zughilfen sind aus.', 'Move hints are off.')}</span></p>`;
  zeigeAktionen([
    r.zustand !== 'geloest' &&
      r.verloren && [
        'rwende',
        L('Zum Fehler', 'To mistake'),
        (r.zustand === 'spiel' && !frei) || !!r.wendeSucht || !r.hist.length,
        r.zustand === 'falsch',
      ],
    r.zustand !== 'geloest' &&
      !r.verloren && ['rzur', L('Zug zurück', 'Undo move'), !r.hist.length, r.zustand === 'falsch'],
    ['rneu', L('Von vorn', 'Restart'), r.zustand === 'spiel' && !r.letzt],
    r.zustand === 'spiel' && [
      'rhilf',
      r.sucht ? L('Moment …', 'One moment …') : tippKnopf(r.rat, L('Hinweis', 'Hint')),
      !frei || !!r.sucht || !!r.wendeSucht || tippFertig(r.rat),
    ],
    ['rauge', hilfenAn() ? L('Hilfen aus', 'Markers off') : L('Hilfen an', 'Markers on'), false],
  ]);
  const blase = coachBlase(r);
  $('status').hidden = $('tafel').hidden = !!blase;
  zeigeBlase(blase);
  if (r.zustand === 'geloest' && !r.gefeiert) {
    r.gefeiert = true;
    $('ausbild').innerHTML = figurSvg(5, 0);
    $('austitel').textContent = L('Gelöst!', 'Solved!');
    $('austext').textContent =
      (r.n ? L('Gewonnen in ', 'Won in ') + ziel + '.' : L('Partie gewonnen.', 'Game won.')) +
      (s > 1 ? L(` ${s} Tage in Folge!`, ` ${s} days in a row!`) : '');
    if (r.kronen) {
      const b = document.createElement('b');
      b.textContent = `+${r.kronen} ${L('Kronen', 'crowns')}`;
      $('austext').append(b);
    }
    if (r.erfolg) $('austext').insertAdjacentHTML('beforeend', erfolgHinweis(r.erfolg));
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
