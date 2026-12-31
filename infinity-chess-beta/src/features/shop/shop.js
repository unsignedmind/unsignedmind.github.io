// Shop: Übersicht, Vorschau mit Kauf und die Erklärung, wie man Kronen bekommt
import { $ } from '../../lib/dom.js';
import {
  ERSTER_SIEG,
  grundwert,
  JE_RAETSEL,
  RAETSEL_AM_TAG,
  VOLLE_SIEGE,
} from '../../lib/kronen.js';
import { BOT_ELO, BOT_MIN, BOT_SCHRITT, botMax } from '../../data/botelo.js';
import { ARTEN, findeWare, WAREN } from '../../data/shop.js';
import { L } from '../../i18n/sprache.js';
import { partieLaeuft } from '../../state/zustand.js';
import { farbStil, zeigeAussehen } from '../../ui/aussehen.js';
import { figurSvg, miniBrett } from '../../ui/figuren.js';
import { muenze } from '../../ui/muenze.js';
import { geheZu, registriereRoute } from '../../router.js';
import { gehoert, gewaehlt, kaufe, kontostand, stelleEin } from './konto.js';

let regal = ARTEN[0]; // offene Abteilung
let ware = null; // in der Vorschau
let frisch = false; // gerade gekauft

const name = (w) => L(w.de, w.en);
const istAktiv = (w) => gewaehlt(w.art) === w;
// Je Art der Name der Abteilung und der einer einzelnen Ware
const ART = {
  brett: () => [L('Bretter', 'Boards'), L('Brett', 'Board')],
  figuren: () => [L('Figuren', 'Pieces'), L('Figurenset', 'Piece set')],
  app: () => ['App', L('App-Design', 'App design')],
};

// Alles wie eingestellt, die Ware in der Vorschau an Stelle ihrer Art
const zeigeEingestelltes = () =>
  zeigeAussehen({
    ...Object.fromEntries(ARTEN.map((art) => [art, gewaehlt(art)])),
    ...(ware && { [ware.art]: ware }),
  });

// Kontostand auf der Startseite und oben im Shop
export function zeigeKonto() {
  const n = kontostand();
  for (const b of document.querySelectorAll('.konto')) {
    const start = b.dataset.geh === 'shop';
    b.innerHTML = `${muenze()}<span>${n}</span>${start ? '<small>Shop</small>' : ''}`;
    b.setAttribute(
      'aria-label',
      start
        ? L(`Shop, du hast ${n} Kronen`, `Shop, you have ${n} crowns`)
        : L(`${n} Kronen. So bekommst du mehr`, `${n} crowns. How to get more`),
    );
  }
}

// ---- Übersicht
const PROBE = { 0: -4, 2: 3, 4: 5, 6: 1, 8: -2 };
const bild = (w) =>
  w.art === 'brett'
    ? `<span style="${farbStil(w)}">${miniBrett(3, PROBE)}</span>`
    : w.art === 'figuren'
      ? miniBrett(3, PROBE, {}, w.id)
      : `<span class="appbild" style="${farbStil(w)}" aria-hidden="true"><b>Infinity Chess</b><i></i><i></i><i></i><i></i></span>`;

const zustand = (w) =>
  istAktiv(w)
    ? L('Aktiv', 'Active')
    : gehoert(w)
      ? L('Gehört dir', 'Yours')
      : `${muenze()}${w.preis}<span class="nurvor">${L(' Kronen', ' crowns')}</span>`;

function zeigeShop() {
  zeigeKonto();
  $('regale').innerHTML = ARTEN.map(
    (art) =>
      `<button type="button" data-regal="${art}" aria-pressed="${art === regal}">${ART[art]()[0]}</button>`,
  ).join('');
  $('waren').innerHTML = WAREN.filter((w) => w.art === regal)
    .map(
      (w) =>
        `<button type="button" class="ware${istAktiv(w) ? ' aktiv' : ''}" data-ware="${w.id}">${bild(w)}<b>${name(w)}</b><small>${zustand(w)}</small></button>`,
    )
    .join('');
}

// ---- Vorschau: Der ganze Bildschirm zeigt sich schon im neuen Aussehen
function zeigeWare() {
  const fehlt = ware.preis - kontostand(),
    meins = gehoert(ware),
    aktiv = istAktiv(ware);
  zeigeEingestelltes();
  zeigeKonto();
  $('warenname').textContent = name(ware);
  $('warenart').textContent = ART[ware.art]()[1] + (meins ? '' : L(' · Vorschau', ' · Preview'));
  $('warenbild').innerHTML =
    miniBrett(5, { 0: -4, 2: -5, 4: -2, 8: -1, 11: -3, 15: 2, 17: 1, 19: 1, 21: 3, 22: 5, 24: 4 }) +
    `<div id="parade" aria-hidden="true">${[1, 2, 3, 4, 5].map((t) => figurSvg(t, 0)).join('')}</div>`;
  const [titel, text] = frisch
    ? [L('Gehört jetzt dir!', "It's yours!"), L('Ist schon eingestellt.', 'Already in use.')]
    : meins
      ? [
          aktiv ? L('Gerade aktiv', 'In use') : L('Gehört dir', 'Yours'),
          L('Du kannst jederzeit wechseln.', 'You can switch at any time.'),
        ]
      : [
          ware.preis + L(' Kronen', ' crowns'),
          fehlt > 0
            ? L(`Dir fehlen noch ${fehlt}.`, `You need ${fehlt} more.`)
            : L(`Danach bleiben dir ${-fehlt}.`, `You will have ${-fehlt} left.`),
        ];
  $('warenstand').innerHTML = `<b>${titel}</b><span>${text}</span>`;
  $('warenknopf').hidden = !meins && fehlt > 0;
  $('warenknopf').textContent = !meins
    ? L(`Für ${ware.preis} Kronen kaufen`, `Buy for ${ware.preis} crowns`)
    : aktiv
      ? L('Damit spielen', 'Play with it')
      : L('Einstellen', 'Use it');
}

function drueckeWarenknopf() {
  if (gehoert(ware) && istAktiv(ware)) return geheZu(partieLaeuft() ? 'partie' : 'einrichten');
  if (gehoert(ware)) stelleEin(ware);
  else frisch = kaufe(ware);
  zeigeWare();
}

// ---- So bekommst du Kronen
const staerksterBot = () =>
  Math.max(...Object.keys(BOT_ELO).flatMap((art) => [5, 6, 7].map((n) => botMax(art, n))));

function zeigeRegeln() {
  zeigeKonto();
  const bots = [];
  for (let elo = BOT_MIN; elo <= staerksterBot(); elo += BOT_SCHRITT) bots.push(elo);
  $('lohnbots').innerHTML = bots
    .map(
      (elo) =>
        `<li><small><span class="nurvor">Bot </span>${elo}</small><b>${muenze()}${grundwert(elo)}<span class="nurvor">${L(' Kronen', ' crowns')}</span></b></li>`,
    )
    .join('');
  $('lohnmehr').innerHTML = [
    [
      L('Gewertete Partie', 'Rated game'),
      L('Zählt auch für deine Elo', 'Also counts towards your Elo'),
      L('+50 %', '+50%'),
    ],
    [
      L('Erster Sieg am Tag', 'First win of the day'),
      L('Jeden Tag neu', 'New every day'),
      '+' + ERSTER_SIEG,
    ],
    [
      L('Tagesrätsel', 'Daily puzzle'),
      L(
        `Je gelöste Aufgabe, bis zu ${RAETSEL_AM_TAG} am Tag`,
        `Per solved challenge, up to ${RAETSEL_AM_TAG} a day`,
      ),
      '+' + JE_RAETSEL,
    ],
  ]
    .map(([a, b, c]) => `<li><span>${a}<small>${b}</small></span><b>${c}</b></li>`)
    .join('');
  $('lohnhalb').innerHTML = [
    L('Remis', 'Draw'),
    L('Sieg mit Coach', 'Win with the coach'),
    L(
      `Ab dem ${VOLLE_SIEGE + 1}. Sieg am selben Tag`,
      `From win ${VOLLE_SIEGE + 1} on the same day`,
    ),
  ]
    .map((t) => `<li>${t}</li>`)
    .join('');
}

export function initShop() {
  zeigeEingestelltes();
  registriereRoute('shop', { betrete: zeigeShop });
  registriereRoute('kronen', { betrete: zeigeRegeln });
  registriereRoute('ware', {
    pruefe: () => (ware ? null : 'shop'),
    betrete: zeigeWare,
    verlasse() {
      if (!ware) return;
      ware = null;
      frisch = false;
      zeigeEingestelltes();
    },
  });
  $('regale').addEventListener('click', (e) => {
    const b = e.target.closest('[data-regal]');
    if (!b) return;
    regal = b.dataset.regal;
    zeigeShop();
    $('regale').querySelector('[aria-pressed=true]').focus();
  });
  $('waren').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ware]');
    if (!b) return;
    ware = findeWare(regal, b.dataset.ware);
    geheZu('ware');
  });
  $('warenknopf').onclick = drueckeWarenknopf;
  // Eigener Weg statt data-geh: „Zurück“ soll danach noch zur Partie führen, aus der man kam
  for (const b of document.querySelectorAll('.konto:not([data-geh])'))
    b.onclick = () => geheZu('kronen');
}
