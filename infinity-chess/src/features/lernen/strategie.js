// Strategie: Übersicht, je Lektion zwei Seiten Erklärung und vier Aufgaben, dazu das gemischte Training ohne Ende
import { $ } from '../../lib/dom.js';
import * as engine from '../../engine/index.js';
import { STRATEGIEN } from '../../data/strategielektionen.js';
import { L } from '../../i18n/sprache.js';
import { figurSvg } from '../../ui/figuren.js';
import { wiederholePfeil, zeigeLernbrett } from '../../ui/lernbrett.js';
import { spiele } from '../../ui/ton.js';
import { geheZu, registriereRoute } from '../../router.js';
import { bestwert, istFertig, merkeFertig, merkeSerie } from './stand.js';
import {
  AUSWAHL,
  beurteile,
  ersatz,
  gemischt,
  nachZug,
  schlagAuf,
  zugVon,
} from './strategieaufgabe.js';
import { beginne, haltenText, tipp, ziehe } from './halten.js';
import {
  frageText,
  mittelText,
  regelName,
  reihenfolgeText,
  richtigText,
  schlechtText,
  unerreichbarText,
  wartenText,
} from './strategietext.js';

const TRAINING = 'strategie'; // Schlüssel des Bestwerts
// Aufgabe vor dem Aufstellen der dritten Figur, der Gegner hat schon zwei gesetzt
const ANFANG = '6P5n4P3r4';
const RAND = 1; // ein Feld der Umgebung ist immer zu sehen

let lauf = null; // {lektion, seite} beim Erklären, {lektion, aufgaben, i} beim Üben oder {serie} im Training
let a = null; // Aufgabe, dazu {wahl, zug, note, fehler, gezeigt, geloest}

const stellung = (b) => engine.stellung(engine.feld(5), engine.liesFiguren(b));
const texte = (x) => L(x.de, x.en);

function zeigeUebersicht() {
  $('strategien').innerHTML =
    STRATEGIEN.map((l) => {
      const [titel, unterzeile] = texte(l),
        ok = istFertig(l.id);
      return `${l.gruppe ? `<h2>${texte(l.gruppe)}</h2>` : ''}<button type="button" class="zeile2${ok ? ' ok' : ''}" data-strategie="${l.id}">${figurSvg(...l.bild)}<span><b>${titel}</b><small>${unterzeile}</small></span>${ok ? `<em>${L('geschafft', 'done')}</em>` : ''}</button>`;
    }).join('') +
    `<button type="button" class="karte2 gelb" data-strategie=""><span><b>${L('Strategie-Training', 'Strategy training')}</b><small>${L('Alles gemischt.', 'All mixed.')} ${
      bestwert(TRAINING)
        ? L(`Bestwert: ${bestwert(TRAINING)} in Folge`, `Best: ${bestwert(TRAINING)} in a row`)
        : L('Wie lang wird deine Serie?', 'How long can your streak get?')
    }</small></span>${figurSvg(4, 0)}</button>`;
}

function starteErklaerung(lektion) {
  for (const s of lektion.seiten) if (s.b) s.g = stellung(s.b);
  lauf = { lektion, seite: 0 };
  a = null;
  zeichne();
  geheZu('lektion');
}

function starteUebung() {
  lauf = { lektion: lauf.lektion, aufgaben: AUSWAHL[lauf.lektion.uebung](), i: 0 };
  naechste();
}

function starteTraining() {
  lauf = { serie: 0 };
  naechste();
  geheZu('lektion');
}

function naechste() {
  const neu = lauf.lektion ? lauf.aufgaben[lauf.i] : gemischt(a?.art);
  a = { ...neu, wahl: null, zug: null, note: null, fehler: 0, geloest: false, gezeigt: false };
  if (a.art === 'reihenfolge') a.g = stellung(ANFANG);
  if (['vorsprung', 'remis'].includes(a.art)) a.spiel = beginne(a);
  else if (nurJaNein()) a.wahl = bauer()[0];
  else if (a.art === 'stellen' && a.hinweis) a.wahl = a.gut[0][0];
  zeichne();
}

// Laufen oder nicht: Hier entscheiden die Knöpfe, außer im gemischten Training
const nurJaNein = () => ['laufen', 'umwandeln'].includes(a.art) && !a.gemischt;

// Um welchen Zug es beim Laufen geht
const bauer = () => a.bauer ?? a.gut[0];

// Bewertet die Antwort. Erlaubte Züge, zu denen es nur etwas Besseres gibt, sind kein Fehler.
function antworte(note, zug) {
  Object.assign(a, { note, zug });
  if (note === 'gut') {
    a.geloest = true;
    spiele('richtig');
    if (!lauf.lektion && !a.fehler) merkeSerie(TRAINING, ++lauf.serie);
  } else if (note === 'schlecht') {
    a.fehler++;
    spiele('falsch');
    if (!lauf.lektion) lauf.serie = 0;
  }
  zeichne();
}

function tippe(s) {
  if (!a || a.geloest || a.art === 'reihenfolge') return;
  const { b } = a.g;
  if (a.spiel) {
    if (ziehe(a.spiel, s)) zeichne();
    return;
  }
  if (a.art === 'setzen') {
    if (a.felder.includes(s)) antworte(beurteile(a, -1, s), [-1, s]);
    return;
  }
  if (nurJaNein()) return;
  if (a.gemischt || ['hinten', 'stellen'].includes(a.art)) {
    if (b[s] > 0) {
      Object.assign(a, { wahl: s, note: null, zug: null });
      zeichne();
    } else if (a.wahl !== null) antworte(beurteile(a, a.wahl, s) ?? 'nie', [a.wahl, s]);
  } else if (b[s] < 0) {
    const zug = schlagAuf(a, s);
    antworte(zug ? beurteile(a, ...zug) : 'nie', zug ?? [null, s]);
  }
}

// Soll der Bauer laufen? Bei zwei Möglichkeiten zählt nur die erste Antwort, sonst kommt noch eine Aufgabe dazu.
function entscheide(laufen) {
  const richtig = laufen === (a.art === 'umwandeln');
  Object.assign(a, { geloest: true, zug: bauer(), note: richtig ? 'gut' : 'schlecht' });
  spiele(richtig ? 'richtig' : 'falsch');
  if (!richtig) lauf.aufgaben.push(...ersatz(a.art, lauf.aufgaben));
  zeichne();
}

const KNOEPFE = {
  ueben: starteUebung,
  lieber: () => entscheide(false),
  laufen: () => entscheide(true),
  bauer: () => waehleFigur(1),
  springer: () => waehleFigur(2),
  turm: () => waehleFigur(4),
  zoom() {
    a.weit = !a.weit;
    zeichne();
  },
  zeig() {
    Object.assign(a, { geloest: true, gezeigt: true, note: 'gut', zug: a.gut[0] });
    if (a.art === 'setzen') a.zug = a.gut.find(([, s]) => a.felder.includes(s));
    if (!lauf.lektion) lauf.serie = 0;
    zeichne();
  },
  nochmal: () => wiederholePfeil($('stbrett')),
  tipp() {
    tipp(a.spiel);
    zeichne();
  },
  neustart() {
    a.spiel = beginne(a);
    zeichne();
  },
  weiter() {
    if (lauf.lektion && ++lauf.i === lauf.aufgaben.length) {
      merkeFertig(lauf.lektion.id);
      zeichneFertig();
    } else naechste();
    $('sttitel').focus({ preventScroll: true });
  },
  folgende: () => starteErklaerung(folgende()),
  training: starteTraining,
};

function waehleFigur(t) {
  a.figur = t;
  antworte(t === 1 ? 'gut' : 'schlecht', null);
}

const folgende = () => STRATEGIEN[STRATEGIEN.indexOf(lauf.lektion) + 1];

// Einträge: [Name in KNOEPFE, Beschriftung, Klasse]
function zeigeKnoepfe(l) {
  const offen =
    $('stknoepfe').contains(document.activeElement) && document.activeElement.dataset.tu;
  $('stknoepfe').innerHTML = l
    .map(
      ([k, t, h = '']) => `<button type="button" class="knopf ${h}" data-tu="${k}">${t}</button>`,
    )
    .join('');
  if (offen) $('stknoepfe').querySelector(`[data-tu="${offen}"]`)?.focus({ preventScroll: true });
}

// Blendet alles aus, was der Zustand nicht braucht
function zeigeTeile(...ids) {
  for (const id of ['stpunkte', 'stwahl', 'stbrett', 'stbilanz', 'sttext', 'stbeleg', 'stfertig'])
    $(id).hidden = !ids.includes(id);
  $('s-lektion').classList.toggle('erklaert', ids.includes('stwahl'));
}

function zeigeKopf(unterzeile, punkte, i) {
  const titel = lauf.lektion
    ? texte(lauf.lektion)[0]
    : L('Strategie-Training', 'Strategy training');
  $('sttitel').innerHTML = titel + (unterzeile ? `<small>${unterzeile}</small>` : '');
  $('stpunkte').innerHTML = Array.from(
    { length: punkte },
    (_, k) => `<i class="${k < i ? 'an' : k === i ? 'jetzt' : ''}"></i>`,
  ).join('');
}

const blase = ([titel, text]) => `<div class="blase"><b>${titel}</b>${text}</div>`;

// Pfeil für den Zug [von, nach] in der Stellung g
function pfeil(g, [von, nach], art = '') {
  const m = zugVon(g, von, nach);
  return { von, nach, art, weg: engine.weglauf(g, m), springer: m.t === 2 };
}
const pfeile = (aufgabe, zug, art, antwort) => [
  ...(zug[0] < 0 ? [] : [pfeil(aufgabe.g, zug, art)]),
  ...(antwort ? [pfeil(nachZug(aufgabe, zug), antwort, 'gegner')] : []),
];

function zeichne() {
  if (!a) return zeichneErklaerung();
  if (a.spiel) return zeichneSpiel();
  const { art, zug, note, geloest, felder } = a,
    antwort = zug && a.schlecht?.get(zug.join('-')),
    wartet = art === 'laufen',
    i = lauf.i;
  zeigeKopf(
    lauf.lektion
      ? L(
          `Aufgabe ${i + 1} von ${lauf.aufgaben.length}`,
          `Task ${i + 1} of ${lauf.aufgaben.length}`,
        )
      : L(
          `Serie ${lauf.serie} · Bestwert ${bestwert(TRAINING)}`,
          `Streak ${lauf.serie} · Best ${bestwert(TRAINING)}`,
        ),
    lauf.aufgaben?.length ?? 0,
    i,
  );
  zeigeTeile(lauf.lektion && 'stpunkte', 'stbrett', 'sttext');

  // Der Turm steht nach der Antwort auf dem gewählten Feld
  const mitTurm = art === 'setzen' && zug;
  if (mitTurm && a.mitTurm?.b[zug[1]] !== 4) a.mitTurm = nachZug(a, zug);
  zeigeLernbrett(
    $('stbrett'),
    mitTurm ? a.mitTurm : a.g,
    {
      weit: a.weit,
      rand: RAND,
      felder: geloest ? null : felder,
      wahl: mitTurm ? zug[1] : a.wahl,
      bedroht:
        art === 'stellen' && note === 'gut' ? engine.gabel(a.g, zugVon(a.g, ...zug)) : undefined,
      falsch: note === 'nie' || note === 'mittel' ? zug[1] : null,
      pfeile:
        zug && (note === 'gut' || note === 'schlecht')
          ? pfeile(a, zug, antwort ? 'rot' : '', antwort)
          : [],
    },
    tippe,
  );

  const text =
    art === 'reihenfolge'
      ? note && reihenfolgeText(a.figur)
      : !note
        ? null
        : wartet && !a.gemischt
          ? wartenText(a, zug, note === 'gut')
          : art === 'umwandeln' && !a.gemischt && note === 'schlecht'
            ? [L('Doch, lauf!', 'Yes, run!'), richtigText(a, zug)[1]]
            : note === 'gut'
              ? richtigText(a, zug)
              : note === 'schlecht'
                ? schlechtText(a, zug)
                : note === 'mittel'
                  ? mittelText(a)
                  : unerreichbarText(a, zug[0]);
  const regel =
    a.gemischt && (geloest || a.fehler > 1)
      ? ` ${geloest ? L('Regel:', 'Rule:') : L('Tipp:', 'Hint:')} ${regelName(art)}.`
      : '';
  const [titel, unter] = frageText(a);
  $('sttext').innerHTML = text
    ? blase([a.gezeigt ? L('So geht es', 'This is how') : text[0], text[1] + regel])
    : `<h2>${titel}</h2><p>${unter}</p>`;

  zeigeKnoepfe(
    geloest
      ? [
          ...(art === 'reihenfolge' || art === 'setzen'
            ? []
            : [['nochmal', L('Nochmal', 'Again')]]),
          ['weiter', L('Weiter', 'Next'), 'haupt'],
        ]
      : art === 'reihenfolge'
        ? [
            ['bauer', figurSvg(1, 0) + L('Bauer', 'Pawn'), 'figurwahl'],
            ['springer', figurSvg(2, 0) + L('Springer', 'Knight'), 'figurwahl'],
            ['turm', figurSvg(4, 0) + L('Turm', 'Rook'), 'figurwahl'],
          ]
        : nurJaNein()
          ? [
              ['lieber', L('Lieber nicht', 'Better not')],
              ['laufen', L('Laufen lassen', 'Let it run')],
            ]
          : [
              ['zoom', a.weit ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out')],
              ['zeig', L('Zeig es mir', 'Show me')],
            ],
  );
}

function zeichneErklaerung() {
  const { lektion, seite } = lauf,
    s = lektion.seiten[seite],
    beleg = s.beleg ?? lektion.beleg,
    notiz = L(
      'Partien gleich starker Bots auf 5 × 5. Bei 50 % macht es keinen Unterschied.',
      'Games between equally strong bots on 5 × 5. 50 % means it makes no difference.',
    ),
    nr = STRATEGIEN.indexOf(lektion) + 1;
  zeigeKopf(
    L(`Strategie ${nr} von ${STRATEGIEN.length}`, `Strategy ${nr} of ${STRATEGIEN.length}`),
    0,
    0,
  );
  zeigeTeile('stwahl', s.bilanz ? 'stbilanz' : 'stbrett', 'sttext', 'stbeleg');
  $('stwahl').innerHTML = lektion.seiten
    .map(
      (x, i) =>
        `<button type="button" data-seite="${i}" aria-pressed="${i === seite}">${texte(x.knopf)}</button>`,
    )
    .join('');
  if (s.bilanz) zeigeBilanz(s.bilanz);
  else {
    const auf = { g: s.g };
    zeigeLernbrett(
      $('stbrett'),
      s.g,
      {
        rand: s.rand ?? RAND,
        wahl: s.wahl,
        bedroht: s.gabel && engine.gabel(s.g, zugVon(s.g, ...s.gut[0])),
        pfeile: [
          ...(s.gut ?? []).map((z) => pfeil(s.g, z)),
          ...(s.schlecht ?? []).flatMap((z) => pfeile(auf, z, 'rot', s.antwort)),
        ],
      },
      () => {},
    );
  }
  $('sttext').innerHTML = blase(texte(s.text));
  $('stbeleg').innerHTML =
    `<b${beleg.schlecht ? ' class="schlecht"' : ''}>${beleg.zahl} %</b><span>${texte(beleg)}</span><small>${beleg.notiz ? texte(beleg.notiz) : notiz}</small>`;
  zeigeKnoepfe([['ueben', L('Jetzt üben', 'Practise now'), 'haupt']]);
}

// Dein Satz und der des Gegners. Auf 5 × 5 hat eine Seite eine Figur mehr.
function zeigeBilanz([ich, gegner]) {
  const reihe = (titel, satz, p, weg) =>
    `<div><b>${titel}</b><div>${satz
      .map(
        (t, i) => `<span${i >= satz.length - weg ? ' class="weg"' : ''}>${figurSvg(t, p)}</span>`,
      )
      .join('')}</div></div>`;
  $('stbilanz').innerHTML =
    reihe(L(`Du hast ${ich} verloren`, `You have lost ${ich}`), [4, 3, 2, 1, 1], 0, ich) +
    reihe(
      L(`Der Gegner hat ${gegner} verloren`, `Your opponent has lost ${gegner}`),
      [4, 2, 3, 1, 1, 1],
      1,
      gegner,
    );
}

function zeichneSpiel() {
  const { spiel } = a,
    { zuege, wahl, letzter, ergebnis } = spiel;
  zeigeKopf(
    L(
      `Zug ${Math.min(zuege + 1, spiel.ziel)} von ${spiel.ziel}`,
      `Move ${Math.min(zuege + 1, spiel.ziel)} of ${spiel.ziel}`,
    ),
    spiel.ziel,
    ergebnis === 'gut' ? spiel.ziel : zuege,
  );
  zeigeTeile('stpunkte', 'stbrett', 'sttext');
  const fokus = $('stbrett').contains(document.activeElement);
  zeigeLernbrett(
    $('stbrett'),
    spiel.g,
    {
      weit: a.weit,
      rand: RAND,
      wahl,
      zeig: spiel.zeig,
      falsch: spiel.falsch,
      pfeile: letzter ? [letzter] : [],
    },
    tippe,
  );
  if (fokus && !$('stbrett').contains(document.activeElement))
    $('stbrett').querySelector('button')?.focus({ preventScroll: true });
  const { frage, text } = haltenText(spiel);
  $('sttext').innerHTML = frage ? `<h2>${text[0]}</h2><p>${text[1]}</p>` : blase(text);
  zeigeKnoepfe(
    ergebnis === 'gut'
      ? [['weiter', L('Weiter', 'Next'), 'haupt']]
      : ergebnis
        ? [['neustart', L('Noch einmal', 'Try again'), 'haupt']]
        : [
            ['zoom', a.weit ? L('Reinzoomen', 'Zoom in') : L('Rauszoomen', 'Zoom out')],
            ['tipp', L('Tipp', 'Hint')],
            ['neustart', L('Von vorn', 'Start over')],
          ],
  );
}

function zeichneFertig() {
  const danach = folgende(),
    zahl = lauf.aufgaben.length;
  zeigeKopf(L('Geschafft', 'Done'), zahl, zahl);
  zeigeTeile('stpunkte', 'stfertig');
  $('stfertig').innerHTML =
    `${figurSvg(5, 0)}<h2>${L('Geschafft!', 'Well done!')}</h2><p>${texte(lauf.lektion.satz)} ${L('Achte in deiner nächsten Partie darauf.', 'Watch for it in your next game.')}</p>`;
  zeigeKnoepfe([
    ['training', L('Training', 'Training')],
    danach
      ? ['folgende', L('Nächste Lektion', 'Next lesson'), 'haupt']
      : ['uebersicht', L('Fertig', 'Done'), 'haupt'],
  ]);
}
KNOEPFE.uebersicht = () => geheZu('strategie');

export function initStrategie() {
  registriereRoute('strategie', { betrete: zeigeUebersicht });
  registriereRoute('lektion', {
    pruefe: () => (lauf ? null : 'strategie'), // nach dem Neuladen gibt es keine Aufgabe mehr
  });
  $('zurstrategie').onclick = () => geheZu('strategie');
  $('strategien').addEventListener('click', (e) => {
    const id = e.target.closest('[data-strategie]')?.dataset.strategie;
    if (id) starteErklaerung(STRATEGIEN.find((l) => l.id === id));
    else if (id === '') starteTraining();
  });
  $('stwahl').addEventListener('click', (e) => {
    const b = e.target.closest('[data-seite]');
    if (!b) return;
    lauf.seite = +b.dataset.seite;
    zeichne();
    $('stwahl').querySelector('[aria-pressed=true]').focus();
  });
  $('stknoepfe').addEventListener('click', (e) => {
    const k = e.target.closest('[data-tu]')?.dataset.tu;
    if (k) KNOEPFE[k]();
  });
}
