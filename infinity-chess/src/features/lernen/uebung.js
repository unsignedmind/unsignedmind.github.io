// Eine Aufgabe nach der anderen, als Lektion mit festen Schritten oder als Blicktraining ohne Ende
import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { LEKTIONEN } from '../../data/lektionen.js';
import { L } from '../../i18n/sprache.js';
import { figurSvg } from '../../ui/figuren.js';
import { wiederholePfeil, zeigeLernbrett } from '../../ui/lernbrett.js';
import { spiele } from '../../ui/ton.js';
import { geheZu, registriereRoute } from '../../router.js';
import { pruefeDauer } from '../erfolge/stand.js';
import { erfolgHinweis } from '../erfolge/text.js';
import { bestwert, merkeFertig, merkeSerie, trainingsbrett } from './stand.js';
import { falschText, frageText, loesungTitel, wegText } from './text.js';

let lauf = null; // {lektion, i Schritt} oder {art, serie}
let u = null; // Aufgabe aus engine.uebung, dazu {weit, geloest, gezeigt, fehler, falsch}

export function starteLektion(lektion) {
  lauf = { lektion, i: 0 };
  naechste();
  geheZu('uebung');
}

export function starteTraining(art) {
  lauf = { art, serie: 0 };
  naechste();
  geheZu('uebung');
}

function naechste() {
  const schritt = lauf.lektion
    ? lauf.lektion.schritte[lauf.i]
    : {
        art: lauf.art,
        wer: Math.random() < 0.4,
        ecke: [1, 2].includes(lauf.art) && Math.random() < 0.25,
      };
  u = {
    ...engine.uebung({ ...schritt, n: lauf.lektion ? 5 : trainingsbrett() }),
    zeig: !!schritt.zeig,
    weit: !!schritt.weit,
    geloest: false,
    gezeigt: false,
    fehler: 0,
    falsch: null, // {s, sperre}
  };
  zeichne();
}

// Nach der Lösung und neben den dunklen Figuren bewirkt ein Tipp nichts
const zaehltNicht = (s) => u.geloest || u.g.b[s] >= 0;

function tippe(s) {
  if (zaehltNicht(s)) return;
  if (s === u.loesung) {
    u.geloest = true;
    u.falsch = null;
    spiele('richtig');
    if (!lauf.lektion && !u.fehler) {
      merkeSerie(lauf.art, ++lauf.serie);
      u.erfolg = pruefeDauer('blick', lauf.serie);
    }
  } else {
    const [von, nach] = u.wer ? [s, u.nach] : [u.von, s];
    u.falsch = { s, sperre: engine.versperrt(u.g, von, nach) };
    u.fehler++;
    spiele('falsch');
    if (!lauf.lektion) lauf.serie = 0;
  }
  zeichne();
}

const KNOEPFE = {
  zoom() {
    u.weit = !u.weit;
    zeichne();
  },
  zeig() {
    u.geloest = u.gezeigt = true;
    u.falsch = null;
    if (!lauf.lektion) lauf.serie = 0;
    zeichne();
  },
  nochmal: () => wiederholePfeil($('uebrett')),
  weiter() {
    if (lauf.lektion && ++lauf.i === lauf.lektion.schritte.length) {
      merkeFertig(lauf.lektion.id);
      zeichneFertig();
    } else naechste();
    $('uetitel').focus({ preventScroll: true });
  },
  fertig: () => geheZu('regeln'),
  folgende: () => starteLektion(folgende()),
  ueben: () => starteTraining(lauf.lektion.art),
};

const folgende = () => LEKTIONEN[LEKTIONEN.indexOf(lauf.lektion) + 1];

// Einträge: [Name in KNOEPFE, Beschriftung, hervorgehoben]
function zeigeKnoepfe(l) {
  const offen =
    $('ueknoepfe').contains(document.activeElement) && document.activeElement.dataset.tu;
  $('ueknoepfe').innerHTML = l
    .map(
      ([k, t, h]) =>
        `<button type="button" class="knopf${h ? ' haupt' : ''}" data-tu="${k}">${t}</button>`,
    )
    .join('');
  if (offen) $('ueknoepfe').querySelector(`[data-tu="${offen}"]`)?.focus({ preventScroll: true });
}

function zeigeKopf() {
  const { lektion, i, art, serie } = lauf;
  const titel = lektion ? L(lektion.de, lektion.en)[0] : L('Blicktraining', 'Edge training');
  const fertig = lektion && i === lektion.schritte.length;
  const unterzeile = lektion
    ? fertig
      ? ''
      : L(
          `Schritt ${i + 1} von ${lektion.schritte.length}`,
          `Step ${i + 1} of ${lektion.schritte.length}`,
        )
    : L(`Serie ${serie} · Bestwert ${bestwert(art)}`, `Streak ${serie} · Best ${bestwert(art)}`);
  $('uetitel').innerHTML = titel + (unterzeile ? `<small>${unterzeile}</small>` : '');
  $('uepunkte').hidden = !lektion;
  if (lektion)
    $('uepunkte').innerHTML = lektion.schritte
      .map((_, k) => `<i class="${k < i ? 'an' : k === i ? 'jetzt' : ''}"></i>`)
      .join('');
}

const blase = ([titel, text]) => `<div class="blase"><b>${titel}</b>${text}</div>`;

function zeichne() {
  zeigeKopf();
  $('uefertig').hidden = true;
  $('uebrett').hidden = $('uetext').hidden = false;
  const { von, nach, weg, geloest, falsch, weit } = u;
  zeigeLernbrett(
    $('uebrett'),
    u.g,
    {
      weit,
      wahl: u.wer ? nach : von,
      zeig: u.zeig && !geloest ? u.loesung : null,
      falsch: falsch?.s,
      sperre: falsch?.sperre,
      loesung: geloest ? { von, nach, weg } : null,
    },
    tippe,
  );
  const [titel, text] = u.zeig ? L(lauf.lektion.start.de, lauf.lektion.start.en) : frageText(u);
  $('uetext').innerHTML = geloest
    ? blase([loesungTitel(u), wegText(u)]) + (u.erfolg ? erfolgHinweis(u.erfolg) : '')
    : falsch
      ? blase(falschText(u, falsch.s, falsch.sperre))
      : `<h2>${titel}</h2><p>${text}</p>`;
  zeigeKnoepfe(
    geloest
      ? [
          ['nochmal', L('Nochmal', 'Again')],
          ['weiter', L('Weiter', 'Next'), true],
        ]
      : [
          ['zoom', weit ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out')],
          ['zeig', L('Zeig es mir', 'Show me')],
        ],
  );
}

function zeichneFertig() {
  const danach = folgende();
  zeigeKopf();
  $('uebrett').hidden = $('uetext').hidden = true;
  $('uefertig').hidden = false;
  $('uefertig').innerHTML = `${figurSvg(5, 0)}<h2>${L('Geschafft!', 'Well done!')}</h2><p>${
    danach
      ? L(
          'Willst du es festigen? Im Blicktraining kommen immer neue Stellungen.',
          'Want more practice? Edge training always has new positions.',
        )
      : L(
          'Das waren alle Lektionen. Im Blicktraining kommen immer neue Stellungen.',
          'Those were all the lessons. Edge training always has new positions.',
        )
  }</p>`;
  zeigeKnoepfe([
    ['ueben', L('Weiter üben', 'Practise')],
    danach
      ? ['folgende', L('Nächste Lektion', 'Next lesson'), true]
      : ['fertig', L('Fertig', 'Done'), true],
  ]);
}

export function initUebung() {
  registriereRoute('uebung', {
    pruefe: () => (lauf ? null : 'regeln'), // nach dem Neuladen gibt es keine Aufgabe mehr
    zurueck: () => (lauf.lektion ? 'regeln' : 'training'),
  });
  $('ueknoepfe').addEventListener('click', (e) => {
    const k = e.target.closest('[data-tu]')?.dataset.tu;
    if (k) KNOEPFE[k]();
  });
}
